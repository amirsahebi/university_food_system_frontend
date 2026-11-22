"use client"

import { useState, useEffect, useCallback } from "react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Wallet,
  ArrowDownLeft,
  ArrowUpRight,
  RotateCcw,
  Sparkles,
  CreditCard,
  RefreshCw,
  Clock,
  CheckCircle2,
  AlertCircle,
  Sliders,
} from "lucide-react"
import api from "@/lib/axios"
import { API_ROUTES, createApiUrl } from "@/lib/api"
import { formatPersianPrice, toPersianDigits, parsePersianInt } from "@/lib/formatters"
import { toast } from "react-hot-toast"

export interface WalletTransactionItem {
  id: number
  amount: number
  balance_after: number
  transaction_type: "deposit" | "order_payment" | "order_refund" | "admin_adjustment"
  transaction_type_display: string
  food_name?: string
  description?: string
  created_at: string
}

interface WalletModalProps {
  isOpen: boolean
  onClose: () => void
  balance: number
  onBalanceUpdate?: (newBalance: number) => void
}

const PRESET_AMOUNTS = [50000, 100000, 200000, 500000]

export function WalletModal({
  isOpen,
  onClose,
  balance,
  onBalanceUpdate,
}: WalletModalProps) {
  const [activeTab, setActiveTab] = useState<"topup" | "history">("topup")
  const [selectedAmount, setSelectedAmount] = useState<number>(100000)
  const [customAmountStr, setCustomAmountStr] = useState<string>("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isLoadingHistory, setIsLoadingHistory] = useState(false)
  const [transactions, setTransactions] = useState<WalletTransactionItem[]>([])

  const fetchWalletDetails = useCallback(async () => {
    setIsLoadingHistory(true)
    try {
      const res = await api.get(createApiUrl(API_ROUTES.GET_WALLET))
      if (res.data) {
        if (onBalanceUpdate && typeof res.data.balance === "number") {
          onBalanceUpdate(res.data.balance)
        }
        if (Array.isArray(res.data.transactions)) {
          setTransactions(res.data.transactions)
        }
      }
    } catch (err) {
      console.error("Error fetching wallet details:", err)
    } finally {
      setIsLoadingHistory(false)
    }
  }, [onBalanceUpdate])

  useEffect(() => {
    if (isOpen) {
      fetchWalletDetails()
    }
  }, [isOpen, fetchWalletDetails])

  const handlePresetSelect = (amount: number) => {
    setSelectedAmount(amount)
    setCustomAmountStr("")
  }

  const handleCustomAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawVal = e.target.value
    const parsed = parsePersianInt(rawVal, 0)
    setCustomAmountStr(rawVal ? formatPersianPrice(parsed) : "")
    setSelectedAmount(parsed)
  }

  const handleTopup = async () => {
    const finalAmount = selectedAmount
    if (finalAmount < 5000) {
      toast.error("حداقل مبلغ شارژ ۵,۰۰۰ تومان می‌باشد")
      return
    }
    if (finalAmount > 10000000) {
      toast.error("حداکثر مبلغ شارژ در هر تراکنش ۱۰,۰۰۰,۰۰۰ تومان می‌باشد")
      return
    }

    setIsSubmitting(true)
    try {
      const callbackUrl = `${window.location.origin}/payment/verify`
      const res = await api.post(createApiUrl(API_ROUTES.WALLET_TOPUP), {
        amount: finalAmount,
        callback_url: callbackUrl,
      })

      if (res.status === 201 && res.data.redirect_url) {
        window.location.href = res.data.redirect_url
      } else {
        toast.error("خطا در ایجاد درخواست درگاه بانکی")
        setIsSubmitting(false)
      }
    } catch (error: unknown) {
      console.error("Error initiating wallet topup:", error)
      toast.error("خطا در اتصال به درگاه پرداخت. لطفاً دوباره تلاش کنید.")
      setIsSubmitting(false)
    }
  }

  const formatJalaliDateTime = (isoString: string) => {
    try {
      const d = new Date(isoString)
      const datePart = d.toLocaleDateString("fa-IR", {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
      const timePart = d.toLocaleTimeString("fa-IR", {
        hour: "2-digit",
        minute: "2-digit",
      })
      return `${datePart} - ساعت ${timePart}`
    } catch {
      return toPersianDigits(isoString)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        dir="rtl"
        className="glass-strong border border-glass-border shadow-2xl rounded-[2.2rem] max-w-md w-full p-0 overflow-hidden font-sans"
      >
        <div className="p-6 pb-4">
          <DialogHeader className="text-right">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="size-11 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center text-white shadow-lg shadow-orange-500/20">
                  <Wallet className="size-5" />
                </div>
                <div>
                  <DialogTitle className="text-lg font-black text-foreground">
                    کیف پول جوان‌فودز
                  </DialogTitle>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    پرداخت آنی و دریافت بی‌درنگ مبالغ عودت
                  </p>
                </div>
              </div>
            </div>
          </DialogHeader>

          {/* Current Balance Hero Card */}
          <div className="mt-5 relative overflow-hidden rounded-3xl p-5 bg-gradient-to-br from-orange-500/15 via-amber-500/10 to-transparent border border-orange-500/20 shadow-inner">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                  <Sparkles className="size-3.5 text-orange-500" />
                  موجودی قابل استفاده
                </span>
                <div className="mt-1.5 flex items-baseline gap-2">
                  <span className="text-3xl font-black text-foreground tracking-tight">
                    {formatPersianPrice(balance)}
                  </span>
                  <span className="text-sm font-bold text-orange-600 dark:text-orange-400">
                    تومان
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={fetchWalletDetails}
                disabled={isLoadingHistory}
                className="size-9 rounded-2xl bg-background/60 hover:bg-background border border-glass-border flex items-center justify-center text-muted-foreground hover:text-foreground transition cursor-pointer"
                title="به‌روزرسانی موجودی"
              >
                <RefreshCw
                  className={`size-4 ${isLoadingHistory ? "animate-spin text-orange-500" : ""}`}
                />
              </button>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <Tabs
          value={activeTab}
          onValueChange={(v) => setActiveTab(v as "topup" | "history")}
          className="w-full"
        >
          <div className="px-6 border-b border-glass-border/60">
            <TabsList className="w-full grid grid-cols-2 p-1 bg-muted/50 rounded-2xl h-11">
              <TabsTrigger
                value="topup"
                className="rounded-xl text-xs font-bold data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm transition"
              >
                افزایش موجودی
              </TabsTrigger>
              <TabsTrigger
                value="history"
                className="rounded-xl text-xs font-bold data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm transition"
              >
                گردش حساب و تراکنش‌ها
              </TabsTrigger>
            </TabsList>
          </div>

          {/* TOPUP TAB CONTENT */}
          <TabsContent value="topup" className="p-6 pt-5 space-y-5 focus-visible:outline-none">
            <div>
              <label className="text-xs font-bold text-foreground block mb-2.5">
                مبالغ پیشنهادی شارژ
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                {PRESET_AMOUNTS.map((amt) => {
                  const isSelected = selectedAmount === amt && !customAmountStr
                  return (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => handlePresetSelect(amt)}
                      className={`h-12 rounded-2xl border text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                        isSelected
                          ? "bg-orange-500 text-white border-orange-500 shadow-md shadow-orange-500/25"
                          : "bg-background/60 hover:bg-background border-glass-border text-foreground"
                      }`}
                    >
                      <span>{formatPersianPrice(amt)}</span>
                      <span className="text-[11px] opacity-80">تومان</span>
                    </button>
                  )
                })}
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-foreground block mb-2">
                یا مبلغ دلخواه (تومان)
              </label>
              <div className="relative">
                <Input
                  type="text"
                  inputMode="numeric"
                  placeholder="مثلاً: ۷۵,۰۰۰"
                  value={customAmountStr}
                  onChange={handleCustomAmountChange}
                  className="h-12 rounded-2xl bg-background/60 border-glass-border text-foreground font-bold text-base px-4 text-left"
                  dir="ltr"
                />
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-medium text-muted-foreground pointer-events-none">
                  تومان
                </span>
              </div>
            </div>

            <div className="rounded-2xl bg-muted/40 p-3 text-[11px] text-muted-foreground flex items-center gap-2 border border-glass-border/40">
              <CreditCard className="size-4 shrink-0 text-orange-500" />
              <span>
                اتصال مستقیم به درگاه امن شاپرک با تمام کارت‌های عضو شبکه شتاب
              </span>
            </div>

            <Button
              variant="brand"
              size="lg"
              className="w-full h-12 rounded-2xl text-sm font-bold shadow-lg shadow-orange-500/20"
              onClick={handleTopup}
              disabled={isSubmitting || selectedAmount <= 0}
            >
              {isSubmitting ? (
                <div className="flex items-center gap-2">
                  <div className="size-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  <span>در حال انتقال به درگاه...</span>
                </div>
              ) : (
                <div className="flex items-center justify-center gap-2">
                  <CreditCard className="size-4" />
                  <span>
                    پرداخت و شارژ {formatPersianPrice(selectedAmount)} تومان
                  </span>
                </div>
              )}
            </Button>
          </TabsContent>

          {/* HISTORY TAB CONTENT */}
          <TabsContent value="history" className="p-6 pt-4 focus-visible:outline-none">
            {isLoadingHistory ? (
              <div className="py-12 flex flex-col items-center justify-center space-y-3">
                <div className="size-8 animate-spin rounded-full border-3 border-orange-500 border-t-transparent" />
                <span className="text-xs text-muted-foreground">در حال بارگذاری تراکنش‌ها...</span>
              </div>
            ) : transactions.length === 0 ? (
              <div className="py-12 text-center space-y-2">
                <Clock className="size-10 mx-auto text-muted-foreground/40" />
                <p className="text-xs font-bold text-foreground">
                  هنوز هیچ تراکنشی در کیف پول شما ثبت نشده است
                </p>
                <p className="text-[11px] text-muted-foreground">
                  با شارژ کیف پول یا ثبت سفارش، تراکنش‌های شما در اینجا نمایش داده خواهند شد.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
                {transactions.map((tx) => {
                  const isCredit = tx.amount > 0
                  return (
                    <div
                      key={tx.id}
                      className="p-3.5 rounded-2xl bg-background/70 border border-glass-border/70 flex items-center justify-between gap-3 shadow-2xs hover:bg-background transition"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`size-10 rounded-2xl flex items-center justify-center shrink-0 ${
                            tx.transaction_type === "order_refund"
                              ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                              : isCredit
                              ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                              : "bg-rose-500/15 text-rose-600 dark:text-rose-400"
                          }`}
                        >
                          {tx.transaction_type === "order_refund" ? (
                            <RotateCcw className="size-4" />
                          ) : isCredit ? (
                            <ArrowDownLeft className="size-4" />
                          ) : (
                            <ArrowUpRight className="size-4" />
                          )}
                        </div>

                        <div className="min-w-0">
                          <div className="text-xs font-bold text-foreground truncate">
                            {tx.description || tx.transaction_type_display}
                          </div>
                          <div className="text-[10px] text-muted-foreground mt-0.5">
                            {formatJalaliDateTime(tx.created_at)}
                          </div>
                        </div>
                      </div>

                      <div className="text-left shrink-0">
                        <div
                          className={`text-xs font-black dir-ltr ${
                            isCredit
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-rose-600 dark:text-rose-400"
                          }`}
                        >
                          {isCredit ? "+" : "-"}
                          {formatPersianPrice(Math.abs(tx.amount))} تومان
                        </div>
                        <div className="text-[10px] text-muted-foreground mt-0.5">
                          مانده: {formatPersianPrice(tx.balance_after)}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}
