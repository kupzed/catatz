import { describe, expect, it } from "vitest";
import {
  getHutangCashFlowAmount,
  getHutangCashFlowBucket,
} from "@/lib/hutang-cashflow";

describe("hutang-cashflow pure helper", () => {
  it("memetakan empat kombinasi tipe dan jenis transaksi ke bucket yang tepat", () => {
    expect(getHutangCashFlowBucket("memberi", "pinjaman")).toBe("piutang_baru");
    expect(getHutangCashFlowBucket("menerima", "pinjaman")).toBe("hutang_baru");
    expect(getHutangCashFlowBucket("memberi", "pembayaran")).toBe(
      "cicilan_piutang",
    );
    expect(getHutangCashFlowBucket("menerima", "pembayaran")).toBe(
      "cicilan_hutang",
    );
  });

  it("menganggap jenis transaksi kosong atau tidak dikenal sebagai pembayaran", () => {
    expect(getHutangCashFlowBucket("memberi", null)).toBe("cicilan_piutang");
    expect(getHutangCashFlowBucket("menerima", undefined)).toBe(
      "cicilan_hutang",
    );
    expect(getHutangCashFlowBucket("memberi", "lainnya")).toBe(
      "cicilan_piutang",
    );
  });

  it("mengembalikan nominal bertanda sesuai arah kas", () => {
    expect(getHutangCashFlowAmount("memberi", "pinjaman", 100000)).toBe(
      -100000,
    );
    expect(getHutangCashFlowAmount("menerima", "pinjaman", 100000)).toBe(
      100000,
    );
    expect(getHutangCashFlowAmount("memberi", "pembayaran", 100000)).toBe(
      100000,
    );
    expect(getHutangCashFlowAmount("menerima", "pembayaran", 100000)).toBe(
      -100000,
    );
  });

  it("mengembalikan null atau nol untuk tipe yang tidak valid", () => {
    expect(getHutangCashFlowBucket("lainnya", "pinjaman")).toBeNull();
    expect(getHutangCashFlowAmount(null, "pinjaman", 100000)).toBe(0);
  });
});
