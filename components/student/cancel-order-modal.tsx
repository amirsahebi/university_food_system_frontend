"use client"

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { AlertCircle, RotateCcw, Wallet, Ticket } from "lucide-react"
import { formatPersianPrice, toPersianDigits } from "@/lib/formatters"

interface CancelOrderModalProps {
  isOpen: boolean
  onClose: () => void
  order: {
    id: number
    price: number | string
    food?: { name?: string }
    has_voucher?: boolean
    voucher_type?: { name?: string }
  } | null
  onConfirm: (orderId: number) => Promise<void>
  isCancelling: boolean
}

export function CancelOrderModal({
  isOpen,
  onClose,
  order,
  onConfirm,
  isCancelling,
}: CancelOrderModalProps) {
  if (!order) return null

  const refundPrice = typeof order.price === "number" ? order.price : parseFloat(String(order.price)) || 0
  const hasVoucher = Boolean(order.has_voucher || order.voucher_type)

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && !isCancelling && onClose()}>
      <DialogContent
        dir="rtl"
        className="glass-strong border border-glass-border shadow-2xl rounded-[2.2rem] max-w-sm w-full p-6 font-sans text-right"
      >
        <DialogHeader className="text-right">
          <div className="flex items-center gap-3">
            <div className="size-11 rounded-2xl bg-destructive-soft text-destructive flex items-center justify-center shrink-0">
              <RotateCcw className="size-5" />
            </div>
            <div>
              <DialogTitle className="text-base font-black text-foreground">
                لغو سفارش غذا
              </DialogTitle>
              <p className="text-xs text-muted-foreground mt-0.5">
                سفارش شماره #{toPersianDigits(order.id)}
              </p>
            </div>
          </div>
        </DialogHeader>

        <div className="my-4 space-y-3">
          <p className="text-xs text-foreground leading-relaxed">
            آیا از لغو سفارش غذای{" "}
            <strong className="text-foreground font-black">
              «{order.food?.name || "انتخاب‌شده"}»
            </strong>{" "}
            اطمینان دارید؟
          </p>

          <div className="rounded-2xl bg-muted/50 p-3.5 space-y-2.5 border border-glass-border/60 text-xs">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <Wallet className="size-3.5 text-orange-500" />
                مبلغ استرداد به کیف پول:
              </span>
              <span className="font-black text-emerald-600 dark:text-emerald-400">
                {formatPersianPrice(refundPrice)} تومان
              </span>
            </div>

            {hasVoucher && (
              <div className="flex items-center justify-between text-muted-foreground pt-1.5 border-t border-glass-border/40">
                <span className="flex items-center gap-1.5">
                  <Ticket className="size-3.5 text-blue-500" />
                  وضعیت سهمیه فیش:
                </span>
                <span className="font-bold text-blue-600 dark:text-blue-400">
                  آزاد و قابل استفاده مجدد
                </span>
              </div>
            )}
          </div>

          <div className="flex items-start gap-2 p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-[11px] text-amber-700 dark:text-amber-400 leading-relaxed">
            <AlertCircle className="size-3.5 shrink-0 mt-0.5" />
            <span>
              مبلغ پرداختی فوراً به موجودی کیف پول شما واریز شده و ظرفیت منو بازگردانده می‌شود.
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2.5 mt-2">
          <Button
            variant="glass"
            className="flex-1 rounded-2xl h-11 text-xs font-bold"
            onClick={onClose}
            disabled={isCancelling}
          >
            انصراف
          </Button>

          <Button
            variant="destructive"
            className="flex-1 rounded-2xl h-11 text-xs font-bold shadow-md shadow-destructive/20"
            onClick={() => onConfirm(order.id)}
            disabled={isCancelling}
          >
            {isCancelling ? (
              <div className="flex items-center gap-2">
                <div className="size-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                <span>در حال لغو...</span>
              </div>
            ) : (
              <span>تایید و استرداد وجه</span>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
