export type HutangCashFlowBucket =
  | "hutang_baru"
  | "piutang_baru"
  | "cicilan_hutang"
  | "cicilan_piutang";

/**
 * Mengklasifikasikan mutasi cicilan berdasarkan tipe hubungan dan jenis transaksi.
 *
 * Pinjaman tambahan diperlakukan sebagai pokok baru (bukan pembayaran) agar arah
 * kasnya sama dengan pencatatan pokok awal:
 * - memberi + pinjaman  -> piutang_baru (kas keluar)
 * - menerima + pinjaman -> hutang_baru (kas masuk)
 * - memberi + pembayaran -> cicilan_piutang (kas masuk)
 * - menerima + pembayaran -> cicilan_hutang (kas keluar)
 */
export function getHutangCashFlowBucket(
  tipe: string | null | undefined,
  jenis: string | null | undefined,
): HutangCashFlowBucket | null {
  const isPinjaman = jenis === "pinjaman";

  if (tipe === "menerima") {
    return isPinjaman ? "hutang_baru" : "cicilan_hutang";
  }

  if (tipe === "memberi") {
    return isPinjaman ? "piutang_baru" : "cicilan_piutang";
  }

  return null;
}

const BUCKET_SIGN: Record<HutangCashFlowBucket, 1 | -1> = {
  hutang_baru: 1,
  cicilan_piutang: 1,
  piutang_baru: -1,
  cicilan_hutang: -1,
};

export function getHutangCashFlowBucketSign(
  bucket: HutangCashFlowBucket,
): 1 | -1 {
  return BUCKET_SIGN[bucket];
}

export function getHutangCashFlowAmount(
  tipe: string | null | undefined,
  jenis: string | null | undefined,
  nominal: number,
): number {
  const bucket = getHutangCashFlowBucket(tipe, jenis);
  if (!bucket) return 0;
  return nominal * getHutangCashFlowBucketSign(bucket);
}
