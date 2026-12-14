import { describe, expect, it } from "vitest";
import { findColumns, matchTracking, TrackingFileError, type TrackingCandidate } from "./tracking-match";

const orders: TrackingCandidate[] = [
  { id: "a", orderNumber: "TO-000001", recipientName: "홍길동", recipientPhone: "010-1111-2222", trackingNumber: null },
  { id: "b", orderNumber: "TO-000002", recipientName: "김수령", recipientPhone: "010-3333-4444", trackingNumber: "111122223333" },
  { id: "c", orderNumber: "TO-000003", recipientName: "이같음", recipientPhone: "010-5555-6666", trackingNumber: null },
  { id: "d", orderNumber: "TO-000004", recipientName: "이같음", recipientPhone: "01055556666", trackingNumber: null },
];

describe("송장번호 ↔ 주문 연결", () => {
  it("머리글 찾기: 제목 줄이 있어도, 보내는 사람 열은 제외", () => {
    const cols = findColumns([["로젠택배 접수 결과"], ["운송장번호", "송하인명", "송하인전화", "수하인명", "수하인 휴대폰", "고객주문번호"]]);
    expect(cols).toEqual({ header: 1, tracking: 0, orderNo: 5, name: 3, phones: [4] });
    expect(() => findColumns([["이름", "전화"]])).toThrow(TrackingFileError);
  });

  it("주문번호 우선, 없으면 이름+전화번호, 애매하면 건너뜀", () => {
    const rows = [
      ["운송장번호", "수하인명", "수하인전화", "비고"],
      ["4001-2345-6789", "아무개", "010-0000-0000", "TO-000001"], // 주문번호(비고 칸)로 연결
      ["400123456790", "김수령", "01033334444", ""], // 이름+전화 → 기존 번호를 바꿈
      ["400123456791", "이같음", "010-5555-6666", ""], // 같은 이름·번호 2건 → 건너뜀
      ["400123456792", "없는사람", "010-9999-9999", ""],
      ["12", "홍길동", "010-1111-2222", ""], // 송장번호 형식 아님
      ["", "빈 줄", "", ""],
      ["400123456793", "홍길동", "010-1111-2222", ""], // TO-000001 두 번째 → 건너뜀
    ];
    const result = matchTracking(rows, orders);
    expect(result.map((r) => [r.line, r.result, r.orderNumber])).toEqual([
      [2, "matched", "TO-000001"],
      [3, "matched", "TO-000002"],
      [4, "skip", null],
      [5, "skip", null],
      [6, "skip", null],
      [8, "skip", "TO-000001"],
    ]);
    expect(result[0].trackingNumber).toBe("4001-2345-6789");
    expect(result[1].note).toContain("111122223333");
    expect(result[2].note).toContain("TO-000003, TO-000004");
  });

  it("이미 같은 번호면 그대로, 모르는 주문번호는 건너뜀", () => {
    const result = matchTracking(
      [
        ["송장번호", "주문번호"],
        ["1111 2222 3333", "TO-000002"],
        ["555566667777", "TO-999999"],
      ],
      orders,
    );
    expect(result.map((r) => r.result)).toEqual(["same", "skip"]);
    expect(result[1].note).toContain("TO-999999");
  });
});
