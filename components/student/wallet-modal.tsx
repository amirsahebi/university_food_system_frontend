"use client"

import React, { useState, useEffect, useCallback } from "react"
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
  ShieldCheck,
  Receipt,
  PlusCircle,
  Plus,
  X,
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
const QUICK_ADD_AMOUNTS = [10000, 50000, 100000]

export function WalletModal({
  isOpen,
  onClose,
  balance,
  onBalanceUpdate,
}: WalletModalProps) {
  const [activeTab, setActiveTab] = useState<"topup" | "history">("topup")
  const [selectedAmount, setSelectedAmount] = useState<number>(100000)
  const [customAmountStr, setCustomAmountStr] = useState<string>("")
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false)

  // Transaction history state
  const [transactions, setTransactions] = useState<WalletTransactionItem[]>([])
  const [isLoadingHistory, setIsLoadingHistory] = useState<boolean>(false)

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
    } catch (error) {
      console.error("Error fetching wallet details:", error)
    } finally {
      setIsLoadingHistory(false)
    }
  }, [onBalanceUpdate])

  // Fetch transactions and latest balance when modal opens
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

  const handleQuickAdd = (bump: number) => {
    const newAmt = (selectedAmount || 0) + bump
    setSelectedAmount(newAmt)
    setCustomAmountStr(formatPersianPrice(newAmt))
  }

  const handleClearCustom = () => {
    setCustomAmountStr("")
    setSelectedAmount(100000)
  }

  const handleTopup = async () => {
    const finalAmount = selectedAmount
    if (finalAmount < 5000) {
      toast.error("حداقل مبلغ شارژ کیف پول ۵٬۰۰۰ تومان است.")
      return
    }

    if (finalAmount > 10000000) {
      toast.error("حداکثر مبلغ شارژ در هر تراکنش ۱۰ میلیون تومان است.")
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
        toast.success("در حال انتقال به درگاه پرداخت...")
        window.location.href = res.data.redirect_url
      } else {
        toast.error("خطا در ایجاد تراکنش بانکی. لطفاً مجدداً تلاش کنید.")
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
      return `${datePart} · ساعت ${timePart}`
    } catch {
      return toPersianDigits(isoString)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        dir="rtl"
        className="glass-strong border border-glass-border shadow-2xl rounded-[2rem] w-[calc(100%-2rem)] sm:w-full max-w-[430px] p-0 overflow-hidden font-sans max-h-[90vh] flex flex-col text-right"
      >
        {/* Header Section */}
        <div className="p-5 sm:p-6 pb-2 pl-12 shrink-0">
          <DialogHeader className="text-right">
            <div className="flex items-center gap-3">
              <div className="size-10 sm:size-11 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center text-white shadow-lg shadow-orange-500/20 shrink-0">
                <Wallet className="size-5" />
              </div>
              <div className="text-right">
                <DialogTitle className="text-base sm:text-lg font-black text-foreground">
                  کیف پول جوان‌فودز
                </DialogTitle>
                <p className="text-xs text-muted-foreground mt-0.5">
                  پرداخت آنی و دریافت بی‌درنگ مبالغ عودت
                </p>
              </div>
            </div>
          </DialogHeader>

          {/* Current Balance Hero Card (Clean Fintech Minimalist) */}
          <div className="mt-3.5 relative overflow-hidden rounded-2xl p-4 bg-muted/40 border border-glass-border/70 shadow-xs">
            {/* Top row: Label + Refresh */}
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-muted-foreground flex items-center gap-1.5">
                <Sparkles className="size-3.5 text-orange-500" />
                موجودی قابل استفاده
              </span>

              <button
                type="button"
                onClick={fetchWalletDetails}
                disabled={isLoadingHistory}
                className="size-7 rounded-lg hover:bg-background/80 text-muted-foreground hover:text-foreground active:scale-95 transition flex items-center justify-center cursor-pointer"
                title="به‌روزرسانی موجودی"
              >
                <RefreshCw
                  className={`size-3.5 ${isLoadingHistory ? "animate-spin text-orange-500" : ""}`}
                />
              </button>
            </div>

            {/* Centerpiece: Prominent Balance Amount */}
            <div className="mt-2 text-center flex items-baseline justify-center gap-1.5">
              <span className="text-3xl sm:text-4xl font-black text-foreground tracking-tight tabular-nums">
                {formatPersianPrice(balance)}
              </span>
              <span className="text-xs sm:text-sm font-bold text-orange-600 dark:text-orange-400">
                تومان
              </span>
            </div>
          </div>
        </div>

        {/* Tabs Control - Explicit dir="rtl" to prevent LTR leakage */}
        <Tabs
          dir="rtl"
          value={activeTab}
          onValueChange={(v) => setActiveTab(v as "topup" | "history")}
          className="w-full flex-1 flex flex-col min-h-0"
        >
          <div className="px-5 sm:px-6 border-b border-glass-border/60 shrink-0">
            <TabsList className="w-full grid grid-cols-2 p-1 bg-muted/50 rounded-2xl h-10">
              <TabsTrigger
                value="topup"
                className="rounded-xl text-xs font-bold data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-xs transition flex items-center justify-center gap-1.5"
              >
                <PlusCircle className="size-3.5" />
                <span>افزایش موجودی</span>
              </TabsTrigger>
              <TabsTrigger
                value="history"
                className="rounded-xl text-xs font-bold data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-xs transition flex items-center justify-center gap-1.5"
              >
                <Receipt className="size-3.5" />
                <span>گردش حساب</span>
              </TabsTrigger>
            </TabsList>
          </div>

          {/* TOPUP TAB CONTENT */}
          <TabsContent
            value="topup"
            className="p-5 sm:p-6 pt-3.5 space-y-3.5 overflow-y-auto overscroll-contain flex-1 focus-visible:outline-none custom-scrollbar"
          >
            {/* Presets */}
            <div className="text-right">
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-bold text-foreground flex items-center gap-1.5 text-right">
                  <CreditCard className="size-3.5 text-orange-500" />
                  مبالغ پیشنهادی شارژ
                </label>
                <span className="text-[10px] text-muted-foreground">انتخاب سریع</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {PRESET_AMOUNTS.map((amt) => {
                  const isSelected = selectedAmount === amt && !customAmountStr
                  const isPopular = amt === 100000
                  return (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => handlePresetSelect(amt)}
                      className={`relative h-11 rounded-xl border text-xs font-bold transition-all duration-200 flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.98] ${
                        isSelected
                          ? "bg-gradient-to-br from-orange-500 to-amber-600 text-white border-orange-500 shadow-md shadow-orange-500/25 ring-2 ring-orange-400/40"
                          : "bg-background/80 hover:bg-background border-glass-border text-foreground hover:border-orange-500/40"
                      }`}
                    >
                      {isPopular && (
                        <span
                          className={`absolute -top-2 right-3 text-[9px] font-black px-1.5 py-0.2 rounded-full ${
                            isSelected
                              ? "bg-white text-orange-600 shadow-2xs"
                              : "bg-orange-500 text-white"
                          }`}
                        >
                          پرطرفدار
                        </span>
                      )}
                      <span className="text-sm font-black tabular-nums">
                        {formatPersianPrice(amt)}
                      </span>
                      <span className={`text-[10px] ${isSelected ? "text-white/90" : "text-muted-foreground"}`}>
                        تومان
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Custom Amount */}
            <div className="text-right">
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-foreground flex items-center gap-1.5 text-right">
                  <Sparkles className="size-3.5 text-orange-500" />
                  یا مبلغ دلخواه
                </label>
                {customAmountStr && (
                  <button
                    type="button"
                    onClick={handleClearCustom}
                    className="text-[11px] text-orange-600 hover:text-orange-700 font-bold flex items-center gap-0.5 cursor-pointer"
                  >
                    <X className="size-3" />
                    پاک کردن
                  </button>
                )}
              </div>

              <div className="relative">
                <Input
                  dir="rtl"
                  type="text"
                  inputMode="numeric"
                  placeholder="مبلغ دلخواه (حداقل ۵٬۰۰۰ تومان)"
                  value={customAmountStr}
                  onChange={handleCustomAmountChange}
                  className="h-11 rounded-xl bg-background/80 border-glass-border text-foreground font-bold text-sm pr-3.5 pl-14 text-right placeholder:text-right placeholder:text-muted-foreground/60 focus-visible:ring-orange-500 shadow-2xs transition tabular-nums"
                />
                <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
                  <span className="text-[10px] font-bold text-muted-foreground bg-muted/70 px-2 py-0.5 rounded-md border border-glass-border/40">
                    تومان
                  </span>
                </div>
              </div>

              {/* Quick Add Helper Chips - 3-column symmetric grid */}
              <div className="mt-2 grid grid-cols-3 gap-2">
                {QUICK_ADD_AMOUNTS.map((bump) => (
                  <button
                    key={bump}
                    type="button"
                    onClick={() => handleQuickAdd(bump)}
                    className="h-8.5 rounded-xl text-xs font-bold bg-muted/60 hover:bg-orange-500/10 hover:text-orange-600 border border-glass-border/70 transition-all flex items-center justify-center gap-1 cursor-pointer active:scale-95"
                  >
                    <Plus className="size-3 text-orange-500" />
                    <span className="tabular-nums text-xs">{formatPersianPrice(bump)}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Security Badge - Single Line Clean */}
            <div className="rounded-xl bg-muted/30 p-2.5 text-xs text-muted-foreground flex items-center gap-2 border border-glass-border/50 text-right">
              <ShieldCheck className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span className="text-[11px] font-medium leading-none">
                پرداخت امن شاپرک با کلیه کارت‌های عضو شتاب
              </span>
            </div>

            {/* Submit Button */}
            <Button
              variant="brand"
              size="lg"
              className="w-full h-11.5 rounded-xl text-xs sm:text-sm font-bold shadow-lg shadow-orange-500/20 active:scale-[0.99] transition cursor-pointer"
              onClick={handleTopup}
              disabled={isSubmitting || selectedAmount < 5000}
            >
              {isSubmitting ? (
                <div className="flex items-center justify-center gap-2">
                  <div className="size-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  <span>در حال انتقال به درگاه بانکی...</span>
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
          <TabsContent
            value="history"
            className="p-5 sm:p-6 pt-3 overflow-y-auto overscroll-contain flex-1 focus-visible:outline-none custom-scrollbar"
          >
            {isLoadingHistory ? (
              <div className="py-14 flex flex-col items-center justify-center space-y-3">
                <div className="size-8 animate-spin rounded-full border-3 border-orange-500 border-t-transparent" />
                <span className="text-xs text-muted-foreground">در حال دریافت تراکنش‌ها...</span>
              </div>
            ) : transactions.length === 0 ? (
              <div className="py-12 text-center space-y-3">
                <div className="size-12 rounded-2xl bg-muted/60 flex items-center justify-center mx-auto text-muted-foreground/60">
                  <Clock className="size-6" />
                </div>
                <div>
                  <p className="text-xs font-bold text-foreground">
                    هنوز هیچ تراکنشی در کیف پول شما ثبت نشده است
                  </p>
                  <p className="text-[11px] text-muted-foreground mt-1 max-w-[240px] mx-auto">
                    با شارژ کیف پول یا ثبت سفارش، ریز تراکنش‌های شما در اینجا ثبت خواهد شد.
                  </p>
                </div>
                <Button
                  variant="glass"
                  size="sm"
                  onClick={() => setActiveTab("topup")}
                  className="rounded-xl text-xs font-bold text-orange-600 hover:text-orange-700"
                >
                  <PlusCircle className="size-3.5 ml-1" />
                  اولین شارژ حساب
                </Button>
              </div>
            ) : (
              <div className="space-y-2.5 pr-0.5">
                {transactions.map((tx) => {
                  const isCredit = tx.amount > 0
                  return (
                    <div
                      key={tx.id}
                      className="p-3.5 rounded-2xl bg-background/80 border border-glass-border/70 flex items-center justify-between gap-3 shadow-2xs hover:bg-background transition"
                    >
                      <div className="flex items-center gap-3 min-w-0 text-right">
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
                          <div className="text-[10px] text-muted-foreground mt-0.5 tabular-nums">
                            {formatJalaliDateTime(tx.created_at)}
                          </div>
                        </div>
                      </div>

                      <div className="text-left shrink-0">
                        <div
                          className={`text-xs font-black dir-ltr tabular-nums ${
                            isCredit
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-rose-600 dark:text-rose-400"
                          }`}
                        >
                          {isCredit ? "+" : "-"}
                          {formatPersianPrice(Math.abs(tx.amount))} تومان
                        </div>
                        <div className="text-[10px] text-muted-foreground mt-0.5 tabular-nums">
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
