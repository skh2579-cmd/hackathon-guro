// 데이터 등록·조회 + 고객 간 접근 차단 (spec §8.3, §11.2, §11.3, §17 보안) — 실제 DB 임시 스키마에서 실행
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AuthorizationError, NotFoundError, type Actor } from "@/lib/auth/actor";
import { getDb } from "@/lib/prisma";
import { ValidationError } from "@/lib/validations/common";
import { createQuote, getQuote, listAllQuotes, listMyQuotes, updateQuote, type QuoteInput } from "./quotes";
import { convertQuoteToOrder, getOrder, listMyOrders, updateOrderStatus } from "./orders";
import { getDesign, listMyDesigns, saveDesign, type DesignInput } from "./designs";
import { createInquiry, listAllInquiries, listMyInquiries } from "./inquiries";
import { createPortfolio, loadPublicPortfolio } from "./portfolio";
import { loadSiteSettings, updateSiteSettings } from "./settings";
import { listCustomers } from "./customers";

const skip = process.env.DB_TEST_SKIP === "1";

async function createUser(role: "customer" | "admin", name: string): Promise<NonNullable<Actor>> {
  const id = randomUUID();
  await getDb().user.create({ data: { id, name, email: `${name}-${id.slice(0, 6)}@test.local`, role } });
  return { userId: id, role };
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

const designInput: DesignInput = {
  shirt_type: "basic_tshirt",
  shirt_color: "white",
  front: { images: [{ asset_id: "a1", image_url: null, original_filename: "logo.png", x: 0.5, y: 0.4, width: 0.2, height: 0.1, rotation: 12.5 }] },
  back: { images: [] },
};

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
      expect((await listAllQuotes(admin)).length).toBeGreaterThanOrEqual(7);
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
  });

  describe("디자인", () => {
    it("회원만 저장, 번호 TA-000001 발급, JSON 그대로 보존", async () => {
      await expect(saveDesign(null, designInput)).rejects.toBeInstanceOf(AuthorizationError);
      const d = await saveDesign(alice, designInput);
      expect(d.designNumber).toBe("TA-000001");
      expect(d.frontDesignJson).toEqual(designInput.front);
      expect((await listMyDesigns(alice)).map((x) => x.id)).toEqual([d.id]);
    });
    it("다른 고객의 디자인은 조회·수정·견적 연결 불가", async () => {
      const [d] = await listMyDesigns(alice);
      await expect(getDesign(bob, d.id)).rejects.toBeInstanceOf(NotFoundError);
      await expect(saveDesign(bob, designInput, d.id)).rejects.toBeInstanceOf(NotFoundError);
      await expect(createQuote(bob, quoteInput({ designId: d.id }))).rejects.toBeInstanceOf(ValidationError);
      const linked = await createQuote(alice, quoteInput({ designId: d.id }));
      expect(linked.designId).toBe(d.id);
      expect((await getDesign(admin, d.id)).status).toBe("submitted");
    });
    it("손상된 디자인 JSON 거부", async () => {
      const bad = { ...designInput, front: { images: [{ ...designInput.front.images[0], x: 9 }] } };
      await expect(saveDesign(alice, bad)).rejects.toBeInstanceOf(ValidationError);
    });
  });

  describe("문의 · 고객", () => {
    it("비회원 문의 접수, 관리자만 전체 조회", async () => {
      await createInquiry(null, { contactName: "게스트", phone: "02-123-4567", email: "g@example.com", inquiryType: "일반", subject: "문의", content: "내용", privacyConsent: true });
      await createInquiry(bob, { contactName: "밥", phone: "010-2222-3333", email: "b@example.com", inquiryType: "일반", subject: "밥 문의", content: "내용", privacyConsent: true });
      expect((await listMyInquiries(bob)).map((i) => i.subject)).toEqual(["밥 문의"]);
      expect(await listMyInquiries(alice)).toHaveLength(0);
      expect(await listAllInquiries(admin)).toHaveLength(2);
      await expect(listAllInquiries(bob)).rejects.toBeInstanceOf(AuthorizationError);
    });
    it("고객 목록은 관리자만, 회원은 고객 레코드 1개", async () => {
      await expect(listCustomers(alice)).rejects.toBeInstanceOf(AuthorizationError);
      const found = await listCustomers(admin, "앨리스");
      expect(found).toHaveLength(1);
      expect(found[0].userId).toBe(alice.userId);
      expect(found[0]._count.quoteRequests).toBe(2);
    });
  });
});
