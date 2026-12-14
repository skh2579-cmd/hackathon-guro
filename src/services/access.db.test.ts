// 데이터 등록·조회 + 고객 간 접근 차단 (spec §8.3, §11.2, §11.3, §17 보안) — 실제 DB 임시 스키마에서 실행
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AuthorizationError, NotFoundError, type Actor } from "@/lib/auth/actor";
import { getDb } from "@/lib/prisma";
import { ValidationError } from "@/lib/validations/common";
import { createQuote, getQuote, listAllQuotes, listMyQuotes, updateQuote, type QuoteInput } from "./quotes";
import { applyTrackingNumbers, updateOrderItemSizes, convertQuoteToOrder, getOrder, isPaymentOverdue, previewTrackingImport, listMyOrders, paymentDueDate, sendOrderEmail, submitMyPaymentInfo, listShippingExport, SHIPPING_EXPORT_COLUMNS, submitMyShipping, updateOrderPayment, updateOrderShipping, updateOrderStatus } from "./orders";
import { getDesign, listMyDesigns, saveDesign, type DesignInput } from "./designs";
import { createInquiry, listAllInquiries, listMyInquiries } from "./inquiries";
import { createPortfolio, loadPublicPortfolio } from "./portfolio";
import { loadSiteSettings, updateSiteSettings } from "./settings";
import { listCustomers } from "./customers";
import type { AssetType } from "@/generated/prisma/enums";
import { getDashboardStats } from "./dashboard";
import { listActivity } from "./activity";
import { getCustomer, linkCustomerToUser } from "./customers";
import { getInquiryForAdmin, updateInquiry } from "./inquiries";
import { cleanupOrphanAssets } from "./assets";
import { approveDesign } from "./designs";

const skip = process.env.DB_TEST_SKIP === "1";
// 테스트는 실제 Supabase 버킷을 건드리지 않도록 로컬 저장소 사용
process.env.SUPABASE_SERVICE_ROLE_KEY = "";
// 테스트가 실제 메일을 보내지 않도록 메일 설정 비움
process.env.RESEND_API_KEY = "";

async function createUser(role: "customer" | "admin", name: string): Promise<NonNullable<Actor>> {
  const id = randomUUID();
  await getDb().user.create({ data: { id, name, email: `${name}-${id.slice(0, 6)}@test.local`, role } });
  return { userId: id, role };
}

/** 업로드·확인이 끝난 파일 레코드 (저장소 없이 DB 만) */
async function createAsset(owner: Actor, assetType: AssetType) {
  const id = randomUUID();
  return getDb().designAsset.create({
    data: { userId: owner?.userId ?? null, filePath: `test/${id}.png`, originalFilename: "logo.png", mimeType: "image/png", fileSize: 1000, assetType },
  });
}

const quoteInput = (over: Partial<QuoteInput> = {}): QuoteInput => ({
  companyName: "테스트 상사",
  contactName: "홍길동",
  phone: "010-1234-5678",
  email: "buyer@example.com",
  clothingType: "반팔 티셔츠",
  quantity: 30,
  printSide: "front",
  privacyConsent: true,
  ...over,
});

const designInputFor = (assetId: string): DesignInput => ({
  shirt_type: "basic_tshirt",
  shirt_color: "white",
  front: { images: [{ asset_id: assetId, image_url: null, original_filename: "logo.png", x: 0.5, y: 0.4, width: 0.2, height: 0.1, rotation: 12.5 }] },
  back: { images: [] },
});

describe.skipIf(skip)("DB 서비스 · 권한", () => {
  let admin: NonNullable<Actor>;
  let alice: NonNullable<Actor>;
  let bob: NonNullable<Actor>;

  beforeAll(async () => {
    admin = await createUser("admin", "admin");
    alice = await createUser("customer", "alice");
    bob = await createUser("customer", "bob");
  });
  afterAll(async () => {
    await getDb().$disconnect();
  });

  describe("사이트 설정 · 포트폴리오", () => {
    it("관리자만 설정 변경, 공개 조회 가능", async () => {
      await expect(updateSiteSettings(alice, { phone: "010-0000-0000" })).rejects.toBeInstanceOf(AuthorizationError);
      await updateSiteSettings(admin, { phone: "010-4933-2532", email: "ghseo@twonart.com" });
      expect(await loadSiteSettings()).toMatchObject({ phone: "010-4933-2532", email: "ghseo@twonart.com", kakaoChannelUrl: null });
    });
    it("숨김 포트폴리오는 공개 목록에 없음", async () => {
      await expect(createPortfolio(null, { title: "x", category: "단체복", imagePath: "/a.svg" })).rejects.toBeInstanceOf(AuthorizationError);
      await createPortfolio(admin, { title: "공개", category: "단체복", imagePath: "/a.svg", isSample: true, displayOrder: 1 });
      await createPortfolio(admin, { title: "숨김", category: "단체복", imagePath: "/b.svg", isVisible: false });
      const list = await loadPublicPortfolio();
      expect(list.map((p) => p.title)).toEqual(["공개"]);
      expect(list[0].isSample).toBe(true);
    });
  });

  describe("견적", () => {
    let aliceQuoteId: string;

    it("개인정보 동의 없이는 접수 불가", async () => {
      await expect(createQuote(null, quoteInput({ privacyConsent: false }))).rejects.toBeInstanceOf(ValidationError);
    });
    it("잘못된 입력 거부", async () => {
      await expect(createQuote(null, quoteInput({ quantity: 0 }))).rejects.toBeInstanceOf(ValidationError);
      await expect(createQuote(null, quoteInput({ email: "not-email" }))).rejects.toBeInstanceOf(ValidationError);
      await expect(createQuote(null, quoteInput({ phone: "12" }))).rejects.toBeInstanceOf(ValidationError);
    });
    it("비회원·회원 견적 접수 + 번호 순차 발급", async () => {
      const guest = await createQuote(null, quoteInput());
      const mine = await createQuote(alice, quoteInput({ contactName: "앨리스" }));
      aliceQuoteId = mine.id;
      expect(guest.quoteNumber).toBe("TQ-000001");
      expect(mine.quoteNumber).toBe("TQ-000002");
      expect(guest.userId).toBeNull();
      expect(mine.userId).toBe(alice.userId);
      expect(mine.privacyConsentAt).toBeInstanceOf(Date);
    });
    it("동시에 접수해도 번호가 겹치지 않음", async () => {
      const results = await Promise.all(Array.from({ length: 5 }, () => createQuote(null, quoteInput())));
      expect(new Set(results.map((q) => q.quoteNumber)).size).toBe(5);
    });
    it("고객은 본인 견적만 조회", async () => {
      expect((await listMyQuotes(alice)).map((q) => q.id)).toEqual([aliceQuoteId]);
      expect(await listMyQuotes(bob)).toHaveLength(0);
      await expect(getQuote(bob, aliceQuoteId)).rejects.toBeInstanceOf(NotFoundError);
      await expect(getQuote(null, aliceQuoteId)).rejects.toBeInstanceOf(AuthorizationError);
      await expect(listMyQuotes(null)).rejects.toBeInstanceOf(AuthorizationError);
      expect((await getQuote(alice, aliceQuoteId)).id).toBe(aliceQuoteId);
    });
    it("관리자는 전체 조회·수정, 고객은 수정 불가", async () => {
      expect((await listAllQuotes(admin)).total).toBeGreaterThanOrEqual(7);
      await expect(listAllQuotes(alice)).rejects.toBeInstanceOf(AuthorizationError);
      await expect(updateQuote(alice, aliceQuoteId, { status: "approved" })).rejects.toBeInstanceOf(AuthorizationError);
      await expect(updateQuote(admin, aliceQuoteId, { status: "converted" })).rejects.toBeInstanceOf(ValidationError);
      expect((await getQuote(admin, aliceQuoteId)).id).toBe(aliceQuoteId);
    });

    it("견적 승인만으로 주문이 생기지 않고, 관리자 전환 후 고객 본인만 주문 조회", async () => {
      await expect(convertQuoteToOrder(admin, aliceQuoteId, { totalAmount: 300000 })).rejects.toBeInstanceOf(ValidationError);
      await updateQuote(admin, aliceQuoteId, { status: "approved", quotedAmount: 300000 });
      expect(await listMyOrders(alice)).toHaveLength(0); // 승인만으로는 주문 없음

      await expect(convertQuoteToOrder(alice, aliceQuoteId)).rejects.toBeInstanceOf(AuthorizationError);
      const order = await convertQuoteToOrder(admin, aliceQuoteId);
      expect(order.orderNumber).toBe("TO-000001");
      expect(order.totalAmount).toBe(300000);
      expect((await getQuote(admin, aliceQuoteId)).status).toBe("converted");

      expect((await listMyOrders(alice)).map((o) => o.id)).toEqual([order.id]);
      expect(await listMyOrders(bob)).toHaveLength(0);
      await expect(getOrder(bob, order.id)).rejects.toBeInstanceOf(NotFoundError);
      const mine = await getOrder(alice, order.id);
      expect(mine.items).toHaveLength(1);
      expect(mine.items[0].unitPrice).toBe(10000);

      await expect(updateOrderStatus(alice, order.id, "printing")).rejects.toBeInstanceOf(AuthorizationError);
      await updateOrderStatus(admin, order.id, "printing", "인쇄 시작");
      const logs = (await getOrder(admin, order.id)).statusLogs;
      expect(logs.map((l) => [l.previousStatus, l.newStatus])).toEqual([
        [null, "confirmed"],
        ["confirmed", "printing"],
      ]);
      expect(logs[1]).toMatchObject({ changedById: admin.userId, memo: "인쇄 시작" });
    });

    it("무통장 입금: 고객은 본인 입금 대기 주문에만 입금 정보 입력, 입금 확인은 관리자만", async () => {
      const [order] = await listMyOrders(alice);
      expect(order).toMatchObject({ paymentStatus: "pending", paymentMethod: "bank_transfer", receiptType: "none", paidAmount: null });

      // 다른 고객은 존재 여부도 모름, 증빙 정보 없이 증빙 요청 불가
      await expect(submitMyPaymentInfo(bob, order.id, { depositorName: "밥", receiptType: "none" })).rejects.toBeInstanceOf(NotFoundError);
      await expect(submitMyPaymentInfo(alice, order.id, { depositorName: "홍길동", receiptType: "tax_invoice", receiptInfo: " " })).rejects.toBeInstanceOf(ValidationError);
      await submitMyPaymentInfo(alice, order.id, { depositorName: "홍길동(테스트상사)", receiptType: "tax_invoice", receiptInfo: "123-45-67890, tax@example.com" });
      expect(await getOrder(alice, order.id)).toMatchObject({ depositorName: "홍길동(테스트상사)", receiptType: "tax_invoice", receiptInfo: "123-45-67890, tax@example.com" });

      // 입금 확인: 관리자만. 금액을 비우면 주문 금액
      const payment = { paymentStatus: "paid" as const, receiptType: "tax_invoice" as const, receiptInfo: "123-45-67890, tax@example.com", receiptIssued: false, depositorName: "홍길동(테스트상사)" };
      await expect(updateOrderPayment(alice, order.id, payment)).rejects.toBeInstanceOf(AuthorizationError);
      const first = await updateOrderPayment(admin, order.id, payment);
      expect(first.becamePaid).toBe(true);
      expect(first.order).toMatchObject({ paymentStatus: "paid", paidAmount: 300000 });
      expect(first.order.paidAt).toBeInstanceOf(Date);
      // 같은 상태로 다시 저장하면 '이번에 입금 확인'이 아님 (메일 중복 방지), 발행 완료 기록
      const second = await updateOrderPayment(admin, order.id, { ...payment, receiptIssued: true });
      expect(second.becamePaid).toBe(false);
      expect(second.order.receiptIssuedAt).toBeInstanceOf(Date);

      // 입금 확인 후에는 고객이 바꿀 수 없음
      await expect(submitMyPaymentInfo(alice, order.id, { depositorName: "다른 이름", receiptType: "none" })).rejects.toBeInstanceOf(ValidationError);
      // 입금 대기로 되돌리면 입금 정보 초기화
      const reverted = await updateOrderPayment(admin, order.id, { ...payment, paymentStatus: "pending" });
      expect(reverted.order).toMatchObject({ paymentStatus: "pending", paidAmount: null, paidAt: null });

      const summaries = (await listActivity(admin, { targetType: "order", targetId: order.id })).map((l) => l.summary);
      expect(summaries.some((s) => s.includes("결제 입금 대기 → 입금 확인 (300,000원)"))).toBe(true);
      expect(summaries.some((s) => s.includes("고객이 입금 정보 입력"))).toBe(true);

      // 메일 설정이 없으면 보내지 않고 사유를 알림 (테스트는 실제 메일을 보내지 않음)
      await expect(sendOrderEmail(admin, order.id, "confirmed")).rejects.toThrow("메일 설정");
      await expect(sendOrderEmail(alice, order.id, "confirmed")).rejects.toBeInstanceOf(AuthorizationError);
    });

    it("입금 기한: 확정 후 7일이 지난 입금 대기만 '기한 지남' (취소 제외)", () => {
      const confirmedAt = new Date("2026-12-01T00:00:00Z");
      const base = { paymentStatus: "pending" as const, orderStatus: "confirmed" as const, confirmedAt, createdAt: confirmedAt };
      expect(paymentDueDate(base).toISOString()).toBe("2026-12-08T00:00:00.000Z");
      expect(isPaymentOverdue(base, new Date("2026-12-07T23:00:00Z"))).toBe(false);
      expect(isPaymentOverdue(base, new Date("2026-12-08T01:00:00Z"))).toBe(true);
      expect(isPaymentOverdue({ ...base, paymentStatus: "paid" }, new Date("2026-12-20T00:00:00Z"))).toBe(false);
      expect(isPaymentOverdue({ ...base, orderStatus: "cancelled" }, new Date("2026-12-20T00:00:00Z"))).toBe(false);
    });
  });

  describe("디자인", () => {
    it("회원만 저장, 번호 TA-000001 발급, image_url 은 서버가 저장소 키로 고정", async () => {
      const asset = await createAsset(alice, "original");
      const input = designInputFor(asset.id);
      await expect(saveDesign(null, input)).rejects.toBeInstanceOf(AuthorizationError);
      const d = await saveDesign(alice, { ...input, front: { images: [{ ...input.front.images[0], image_url: "https://evil.example/x.png" }] } });
      expect(d.designNumber).toBe("TA-000001");
      expect(d.frontDesignJson).toEqual({ images: [{ ...input.front.images[0], image_url: asset.filePath }] });
      expect((await listMyDesigns(alice)).map((x) => x.id)).toEqual([d.id]);
      expect((await getDb().designAsset.findUnique({ where: { id: asset.id } }))?.designId).toBe(d.id);
    });
    it("다른 사람의 파일·존재하지 않는 파일로는 저장 불가", async () => {
      const bobAsset = await createAsset(bob, "original");
      await expect(saveDesign(alice, designInputFor(bobAsset.id))).rejects.toBeInstanceOf(ValidationError);
      await expect(saveDesign(alice, designInputFor(randomUUID()))).rejects.toBeInstanceOf(ValidationError);
      const preview = await createAsset(alice, "front_preview");
      await expect(saveDesign(alice, designInputFor(preview.id))).rejects.toBeInstanceOf(ValidationError); // 미리보기를 원본으로 사용 불가
    });
    it("다른 고객의 디자인은 조회·수정·견적 연결 불가", async () => {
      const [d] = await listMyDesigns(alice);
      const own = (d.frontDesignJson as { images: { asset_id: string }[] }).images[0].asset_id;
      await expect(getDesign(bob, d.id)).rejects.toBeInstanceOf(NotFoundError);
      await expect(saveDesign(bob, designInputFor(own), d.id)).rejects.toBeInstanceOf(NotFoundError);
      await expect(createQuote(bob, quoteInput({ designId: d.id }))).rejects.toBeInstanceOf(ValidationError);
      const linked = await createQuote(alice, quoteInput({ designId: d.id }));
      expect(linked.designId).toBe(d.id);
      expect((await getDesign(admin, d.id)).status).toBe("submitted");
    });
    it("수정 시 쓰지 않는 파일은 정리되고 미리보기가 연결됨", async () => {
      const [d] = await listMyDesigns(alice);
      const oldAssetId = (d.frontDesignJson as { images: { asset_id: string }[] }).images[0].asset_id;
      const newAsset = await createAsset(alice, "original");
      const preview = await createAsset(alice, "front_preview");
      const updated = await saveDesign(alice, { ...designInputFor(newAsset.id), frontPreviewAssetId: preview.id }, d.id);
      expect(updated.frontPreviewPath).toBe(preview.filePath);
      expect(await getDb().designAsset.findUnique({ where: { id: oldAssetId } })).toBeNull();
      expect(updated.designNumber).toBe("TA-000001");
    });
    it("손상된 디자인 JSON 거부", async () => {
      const asset = await createAsset(alice, "original");
      const input = designInputFor(asset.id);
      const bad = { ...input, front: { images: [{ ...input.front.images[0], x: 9 }] } };
      await expect(saveDesign(alice, bad)).rejects.toBeInstanceOf(ValidationError);
    });
  });

  describe("견적 첨부 파일", () => {
    it("본인 첨부만 연결, 다른 사람 파일·이미 연결된 파일 거부", async () => {
      const mine = await createAsset(alice, "attachment");
      const bobs = await createAsset(bob, "attachment");
      await expect(createQuote(alice, quoteInput({ attachmentIds: [bobs.id] }))).rejects.toBeInstanceOf(ValidationError);
      const q = await createQuote(alice, quoteInput({ attachmentIds: [mine.id] }));
      expect((await getQuote(alice, q.id)).attachments.map((a) => a.id)).toEqual([mine.id]);
      await expect(createQuote(alice, quoteInput({ attachmentIds: [mine.id] }))).rejects.toBeInstanceOf(ValidationError);
    });
    it("비회원은 소유자 없는 첨부만, 회원 파일은 불가", async () => {
      const guestFile = await createAsset(null, "attachment");
      const aliceFile = await createAsset(alice, "attachment");
      await expect(createQuote(null, quoteInput({ attachmentIds: [aliceFile.id] }))).rejects.toBeInstanceOf(ValidationError);
      const q = await createQuote(null, quoteInput({ attachmentIds: [guestFile.id] }));
      expect((await getQuote(admin, q.id)).attachments).toHaveLength(1);
    });
    it("첨부는 최대 5개", async () => {
      const files = await Promise.all(Array.from({ length: 6 }, () => createAsset(alice, "attachment")));
      await expect(createQuote(alice, quoteInput({ attachmentIds: files.map((f) => f.id) }))).rejects.toBeInstanceOf(ValidationError);
    });
  });

  describe("문의 · 고객", () => {
    it("비회원 문의 접수, 관리자만 전체 조회", async () => {
      await createInquiry(null, { contactName: "게스트", phone: "02-123-4567", email: "g@example.com", inquiryType: "일반", subject: "문의", content: "내용", privacyConsent: true });
      await createInquiry(bob, { contactName: "밥", phone: "010-2222-3333", email: "b@example.com", inquiryType: "일반", subject: "밥 문의", content: "내용", privacyConsent: true });
      expect((await listMyInquiries(bob)).map((i) => i.subject)).toEqual(["밥 문의"]);
      expect(await listMyInquiries(alice)).toHaveLength(0);
      expect((await listAllInquiries(admin)).items).toHaveLength(2);
      await expect(listAllInquiries(bob)).rejects.toBeInstanceOf(AuthorizationError);
    });
    it("고객 목록은 관리자만, 회원은 고객 레코드 1개", async () => {
      await expect(listCustomers(alice)).rejects.toBeInstanceOf(AuthorizationError);
      const found = (await listCustomers(admin, { search: "앨리스" })).items;
      expect(found).toHaveLength(1);
      expect(found[0].userId).toBe(alice.userId);
      expect(found[0]._count.quoteRequests).toBe(3);
    });
  });

  describe("관리자", () => {
    it("대시보드 통계는 실제 데이터 기준 (취소 주문 제외)", async () => {
      await expect(getDashboardStats(alice)).rejects.toBeInstanceOf(AuthorizationError);
      const stats = await getDashboardStats(admin);
      const db = getDb();
      expect(stats.customers).toBe(await db.customer.count());
      expect(stats.newQuotes).toBe(await db.quoteRequest.count({ where: { status: "received" } }));
      expect(stats.newInquiries).toBe(await db.inquiry.count({ where: { status: "new" } }));
      expect(stats.printingOrders).toBe(1);
      expect(stats.total).toMatchObject({ orders: 1, quantity: 30, amount: 300000 });
      expect(stats.month.amount).toBe(300000);
      // 취소하면 매출에서 제외
      const [order] = await listMyOrders(alice);
      await updateOrderStatus(admin, order.id, "cancelled", "테스트 취소");
      expect((await getDashboardStats(admin)).total.amount).toBe(0);
      await updateOrderStatus(admin, order.id, "printing", "취소 철회");
    });
    it("관리자 작업은 이력에 남음", async () => {
      await expect(listActivity(alice)).rejects.toBeInstanceOf(AuthorizationError);
      const logs = await listActivity(admin);
      const actions = logs.map((l) => l.action);
      expect(actions).toEqual(expect.arrayContaining(["quote.update", "quote.convert", "order.status", "settings.update", "portfolio.create"]));
      // 고객이 남기는 이력은 입금 정보 입력뿐 (관리자가 확인할 수 있도록 같은 이력에 기록)
      const byCustomer = logs.filter((l) => l.actorId !== admin.userId);
      expect(byCustomer.map((l) => [l.action, l.actorId])).toEqual([["order.payment_info", alice.userId]]);
    });
    it("고객 누적 통계·회원 연결", async () => {
      const [aliceCustomer] = (await listCustomers(admin, { search: "앨리스" })).items;
      const detail = await getCustomer(admin, aliceCustomer.id);
      expect(detail.stats).toMatchObject({ orderCount: 1, totalQuantity: 30, totalAmount: 300000 });
      expect(detail.stats.firstInquiryAt).toBeInstanceOf(Date);
      // 비회원 견적 고객을 회원(bob)에 연결
      const guest = await createQuote(null, quoteInput({ contactName: "연결대상", email: "link@example.com" }));
      await expect(linkCustomerToUser(alice, guest.customerId, "x@y.com")).rejects.toBeInstanceOf(AuthorizationError);
      await expect(linkCustomerToUser(admin, guest.customerId, "nobody@test.local")).rejects.toBeInstanceOf(ValidationError);
      const bobUser = await getDb().user.findUniqueOrThrow({ where: { id: bob.userId } });
      const bobCustomer = await getDb().customer.findUnique({ where: { userId: bob.userId } });
      if (bobCustomer) {
        // 이미 고객 정보가 있는 회원에게는 다른 고객을 연결할 수 없음
        await expect(linkCustomerToUser(admin, guest.customerId, bobUser.email)).rejects.toBeInstanceOf(ValidationError);
      }
      const carol = await createUser("customer", "carol");
      const carolEmail = (await getDb().user.findUniqueOrThrow({ where: { id: carol.userId } })).email;
      await linkCustomerToUser(admin, guest.customerId, carolEmail);
      expect((await listMyQuotes(carol)).map((q) => q.id)).toEqual([guest.id]);
    });
    it("문의 처리 시 담당자 기록", async () => {
      const [inq] = (await listAllInquiries(admin, { status: "new" })).items;
      await updateInquiry(admin, inq.id, { status: "answered", adminMemo: "전화로 안내함" });
      const detail = await getInquiryForAdmin(admin, inq.id);
      expect(detail).toMatchObject({ status: "answered", adminMemo: "전화로 안내함", assignedToId: admin.userId });
    });
    it("최종 승인 디자인은 고객이 수정 불가", async () => {
      const [d] = await listMyDesigns(alice);
      await expect(approveDesign(alice, d.id)).rejects.toBeInstanceOf(AuthorizationError);
      await approveDesign(admin, d.id);
      const assetId = (d.frontDesignJson as { images: { asset_id: string }[] }).images[0].asset_id;
      await expect(saveDesign(alice, designInputFor(assetId), d.id)).rejects.toBeInstanceOf(ValidationError);
    });
    it("연결 안 된 업로드 파일 정리 (24시간 경과분만)", async () => {
      const fresh = await createAsset(alice, "attachment");
      const old = await createAsset(alice, "attachment");
      await getDb().designAsset.update({ where: { id: old.id }, data: { createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000) } });
      await expect(cleanupOrphanAssets(alice)).rejects.toBeInstanceOf(AuthorizationError);
      const result = await cleanupOrphanAssets(admin);
      expect(result.unlinked).toBeGreaterThanOrEqual(1);
      expect(await getDb().designAsset.findUnique({ where: { id: old.id } })).toBeNull();
      expect(await getDb().designAsset.findUnique({ where: { id: fresh.id } })).not.toBeNull();
    });
  });

  describe("받는 방법 · 배송지", () => {
    const address = { recipientName: "김수령", recipientPhone: "010-2222-3333", postalCode: "02719", address: "서울 성북구 정릉로 307", addressDetail: "B201호", deliveryMemo: "경비실" };

    it("견적 때 입력한 배송지가 주문으로 넘어가고, 고객은 출고 전까지만 수정", async () => {
      await expect(createQuote(bob, quoteInput({ contactName: "밥", shipping: { deliveryMethod: "parcel", postalCode: "123" } }))).rejects.toBeInstanceOf(ValidationError);
      const quote = await createQuote(bob, quoteInput({ contactName: "밥", shipping: { deliveryMethod: "parcel", ...address } }));
      expect(quote).toMatchObject({ deliveryMethod: "parcel", ...address });
      await updateQuote(admin, quote.id, { status: "approved", quotedAmount: 50000 });
      const order = await convertQuoteToOrder(admin, quote.id);
      expect(order).toMatchObject({ deliveryMethod: "parcel", ...address, trackingNumber: null });

      // 다른 고객은 수정 불가, 본인은 빈 주소로 저장 불가
      await expect(submitMyShipping(alice, order.id, { deliveryMethod: "pickup" })).rejects.toBeInstanceOf(NotFoundError);
      await expect(submitMyShipping(bob, order.id, { deliveryMethod: "parcel" })).rejects.toBeInstanceOf(ValidationError);
      await submitMyShipping(bob, order.id, { deliveryMethod: "parcel", ...address, addressDetail: "B202호" });
      expect((await getOrder(bob, order.id)).addressDetail).toBe("B202호");

      // 관리자: 송장번호 (고객은 못 함)
      await expect(updateOrderShipping(bob, order.id, { deliveryMethod: "parcel", ...address, trackingNumber: "1" })).rejects.toBeInstanceOf(AuthorizationError);
      await updateOrderShipping(admin, order.id, { deliveryMethod: "parcel", ...address, trackingNumber: "123-4567-8901" });
      expect((await getOrder(bob, order.id)).trackingNumber).toBe("123-4567-8901");

      // 입금 확인하면 '주문 확정' → '제작 대기' 자동 진행 (이력 남김)
      const paid = await updateOrderPayment(admin, order.id, { paymentStatus: "paid", receiptType: "none", receiptIssued: false });
      expect(paid).toMatchObject({ becamePaid: true, advanced: true });
      const afterPaid = await getOrder(admin, order.id);
      expect(afterPaid.orderStatus).toBe("waiting");
      expect(afterPaid.statusLogs.at(-1)).toMatchObject({ previousStatus: "confirmed", newStatus: "waiting", memo: "입금 확인", changedById: admin.userId });
      // 이미 진행 중인 주문은 다시 입금 확인해도 상태를 건드리지 않음
      await updateOrderPayment(admin, order.id, { paymentStatus: "pending", receiptType: "none", receiptIssued: false });
      expect((await updateOrderPayment(admin, order.id, { paymentStatus: "paid", receiptType: "none", receiptIssued: false })).advanced).toBe(false);

      // 택배 접수 엑셀: 배송지 있는 택배 주문만 행으로, 배송지 없는 주문은 따로 알림 (관리자만)
      await expect(listShippingExport(bob)).rejects.toBeInstanceOf(AuthorizationError);
      const exported = await listShippingExport(admin);
      const [aliceOrder] = await listMyOrders(alice); // 배송지 없이 진행 중인 주문
      expect(exported.missing).toContain(aliceOrder.orderNumber);
      const row = exported.rows.find((r) => r[0] === order.orderNumber);
      // 상세주소는 위에서 관리자가 저장한 B201호, 마지막 칸은 업체명(없으면 담당자명)
      const bobCustomer = await getDb().customer.findUniqueOrThrow({ where: { id: order.customerId } });
      expect(row).toEqual([order.orderNumber, "김수령", "010-2222-3333", "010-2222-3333", "02719", "서울 성북구 정릉로 307", "B201호", "반팔 티셔츠 30장", "1", "선불", "경비실", bobCustomer.companyName ?? bobCustomer.contactName]);
      expect(row).toHaveLength(SHIPPING_EXPORT_COLUMNS.length);
      expect((await listShippingExport(admin, { status: "printing" })).rows).toHaveLength(0);

      // 출고 안내 메일은 출고 완료 주문만
      await expect(sendOrderEmail(admin, order.id, "shipped")).rejects.toThrow("출고 완료된 주문만");

      // 출고 후에는 고객 수정 불가
      await updateOrderStatus(admin, order.id, "shipped");
      await expect(sendOrderEmail(admin, order.id, "shipped")).rejects.toThrow("메일 설정"); // 테스트는 메일 끔
      await expect(submitMyShipping(bob, order.id, { deliveryMethod: "pickup" })).rejects.toBeInstanceOf(ValidationError);

      // 방문 수령으로 바꾸면 주소·송장번호 정리
      const pickup = await updateOrderShipping(admin, order.id, { deliveryMethod: "pickup", ...address, trackingNumber: "999" });
      expect(pickup).toMatchObject({ deliveryMethod: "pickup", address: null, recipientName: null, trackingNumber: null, deliveryMemo: "경비실" });

      const summaries = (await listActivity(admin, { targetType: "order", targetId: order.id })).map((l) => l.summary);
      expect(summaries.some((s) => s.includes("고객이 배송지 입력"))).toBe(true);
      expect(summaries.some((s) => s.includes("송장번호 123-4567-8901"))).toBe(true);
    });

    it("송장번호 일괄 입력: 미리보기 후 저장하면 출고 완료까지 (관리자만)", async () => {
      const quote = await createQuote(bob, quoteInput({ contactName: "밥", shipping: { deliveryMethod: "parcel", ...address, recipientName: "박일괄", recipientPhone: "010-7777-8888" } }));
      await updateQuote(admin, quote.id, { status: "approved", quotedAmount: 20000 });
      const order = await convertQuoteToOrder(admin, quote.id);

      const file = [
        ["운송장번호", "수하인명", "수하인전화"],
        ["400111222333", "박일괄", "01077778888"], // 이름+전화로 연결
        ["400111222334", "모르는분", "01000000000"],
      ];
      await expect(previewTrackingImport(bob, file)).rejects.toBeInstanceOf(AuthorizationError);
      const preview = await previewTrackingImport(admin, file);
      expect(preview.map((m) => [m.result, m.orderNumber])).toEqual([
        ["matched", order.orderNumber],
        ["skip", null],
      ]);

      const items = [{ orderId: order.id, trackingNumber: "400111222333" }];
      await expect(applyTrackingNumbers(bob, items, { markShipped: true })).rejects.toBeInstanceOf(AuthorizationError);
      const [result] = await applyTrackingNumbers(admin, items, { markShipped: true });
      expect(result).toMatchObject({ orderNumber: order.orderNumber, ok: true, shipped: true });
      const saved = await getOrder(admin, order.id);
      expect(saved).toMatchObject({ trackingNumber: "400111222333", orderStatus: "shipped" });
      expect(saved.completedAt).toBeInstanceOf(Date);
      expect(saved.statusLogs.at(-1)).toMatchObject({ previousStatus: "confirmed", newStatus: "shipped", changedById: admin.userId });

      // 다시 넣어도 상태는 그대로(이미 출고), 없는 주문은 실패로 알려줌
      const again = await applyTrackingNumbers(admin, [...items, { orderId: "00000000-0000-0000-0000-000000000000", trackingNumber: "1" }], { markShipped: true });
      expect(again.map((r) => [r.ok, r.shipped])).toEqual([
        [true, false],
        [false, false],
      ]);
      // 다시 미리보기하면 이미 같은 번호
      expect((await previewTrackingImport(admin, file))[0].result).toBe("same");
    });
  });

  describe("사이즈별 수량", () => {
    it("견적의 사이즈 합계가 수량, 주문으로 넘어가고 관리자가 수정하면 총 수량·단가 재계산", async () => {
      // 폼의 총 수량(999)보다 사이즈 합계가 우선
      const quote = await createQuote(bob, quoteInput({ contactName: "밥", quantity: 999, sizeQuantities: { S: "5", M: "10", L: "", "110": "3" } }));
      expect(quote.quantity).toBe(18);
      expect(quote.sizeQuantities).toEqual({ S: 5, M: 10, "110": 3 });
      await expect(createQuote(bob, quoteInput({ sizeQuantities: { XXXXL: 1 } }))).rejects.toBeInstanceOf(ValidationError);

      await updateQuote(admin, quote.id, { status: "approved", quotedAmount: 180000 });
      const order = await convertQuoteToOrder(admin, quote.id);
      const [item] = (await getOrder(admin, order.id)).items;
      expect(item).toMatchObject({ quantity: 18, sizeQuantities: { S: 5, M: 10, "110": 3 }, unitPrice: 10000, subtotal: 180000 });

      // 상담 후 사이즈 변경 → 총 수량 20, 소계 그대로, 단가 9,000
      await expect(updateOrderItemSizes(bob, item.id, { sizeQuantities: { S: 20 } })).rejects.toBeInstanceOf(AuthorizationError);
      const updated = await updateOrderItemSizes(admin, item.id, { sizeQuantities: { S: "8", M: "12" } });
      expect(updated.totalQuantity).toBe(20);
      const [after] = (await getOrder(admin, order.id)).items;
      expect(after).toMatchObject({ quantity: 20, sizeQuantities: { S: 8, M: 12 }, unitPrice: 9000, subtotal: 180000 });

      // 사이즈를 비우면 총 수량으로 (사이즈 미정)
      await updateOrderItemSizes(admin, item.id, { sizeQuantities: {}, quantity: 25 });
      const [cleared] = (await getOrder(admin, order.id)).items;
      expect(cleared).toMatchObject({ quantity: 25, sizeQuantities: null });
      await expect(updateOrderItemSizes(admin, item.id, { sizeQuantities: {} })).rejects.toBeInstanceOf(ValidationError);

      const summaries = (await listActivity(admin, { targetType: "order", targetId: order.id })).map((l) => l.summary);
      expect(summaries.some((s) => s.includes("수량 S 5 · M 10 · 110(아동) 3 → S 8 · M 12 (총 20장)"))).toBe(true);

      // 출고 후에는 수정 불가
      await updateOrderStatus(admin, order.id, "shipped");
      await expect(updateOrderItemSizes(admin, item.id, { sizeQuantities: { S: 1 } })).rejects.toBeInstanceOf(ValidationError);
    });
  });
});
