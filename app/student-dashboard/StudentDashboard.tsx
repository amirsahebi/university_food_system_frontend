"use client"

import { useMemo, useState, useEffect, useCallback, type ReactNode } from "react"
import { useRouter } from "next/navigation"
import Image from "next/image"
import { motion, AnimatePresence } from "framer-motion"
import { NotificationCenter } from "@/components/notification-center"
import { InteractiveDateSlider } from "@/components/interactive-date-slider"
import {
  Utensils,
  Clock,
  LogOut,
  X,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Copy,
  CheckCheck,
  ShieldCheck,
  Info,
  Ticket,
  Sun,
  Moon,
  ShoppingBag,
  User,
  Download,
  AlertCircle,
  ChevronDown,
  Wallet,
  RotateCcw,
  Plus,
} from "lucide-react"
import { WalletModal } from "@/components/student/wallet-modal"
import { CancelOrderModal } from "@/components/student/cancel-order-modal"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { FoodImage } from "@/components/ui/food-image"
import { cn } from "@/lib/utils"
import { toast, Toaster } from "react-hot-toast"
import { DateObject } from "react-multi-date-picker"
import { API_ROUTES, createApiUrl } from "@/lib/api"
import api from "@/lib/axios"
import { useAuth } from "@/lib/auth-context"
import { toPersianDigits, formatPersianPrice } from "@/lib/formatters"

/* ---------- Data Types ---------- */
interface TimeSlot {
  id: number
  start_time: string
  end_time: string
  capacity?: number
}

interface TrustScoreData {
  trust_score: number
  trust_score_updated_at: string
  can_use_vouchers: boolean
  status: "good" | "recovery_in_progress"
  recovery_info?: {
    points_to_recover: number
    estimated_days: number
    recovery_rate: string
    message: string
  }
}

interface UserProfile {
  id?: number
  username?: string
  first_name?: string
  last_name?: string
  phone_number?: string
  student_number?: string
  role?: string
  avatar_url?: string
  student?: {
    id?: number
    first_name?: string
    last_name?: string
    phone_number?: string
  }
  trust_score?: number
  trust_score_recovery_days?: number
  trust_score_data?: TrustScoreData
  wallet_balance?: number
}

interface VoucherType {
  id: number
  code: string
  name: string
  discount_amount: number | string
  is_active: boolean
  description?: string
}

interface MenuItem {
  id: number
  food: {
    id: number
    name: string
    price: number
    image_url: string
    category_id: number
    category_name: string
    allowed_vouchers?: VoucherType[]
    allowed_extra_vouchers?: VoucherType[]
    supports_extra_voucher?: boolean
  }
  start_time: string
  end_time: string
  time_slot_count: number
  time_slot_capacity: number
  daily_capacity: number
  is_available: boolean
  time_slots: TimeSlot[]
}

interface DailyMenu {
  id: number
  date: string
  meal_type: string
  items: MenuItem[]
}

type ReservationStatus =
  | "waiting"
  | "preparing"
  | "ready_to_pickup"
  | "picked_up"
  | "not_picked_up"
  | "pending_payment"
  | "cancelled"

interface Reservation {
  id: number
  student: {
    id: number
    phone_number: string
  }
  food: {
    id: number
    name: string
    image_url: string
  }
  time_slot: TimeSlot
  reserved_date: string
  voucher_type?: VoucherType
  extra_voucher_type?: VoucherType
  voucher_discount_applied?: number
  has_voucher: boolean
  has_extra_voucher?: boolean
  price: number
  status: ReservationStatus
  delivery_code: string
  reservation_number: string
  payment_status?: "pending" | "paid" | "failed"
  meal_type: string
  can_cancel?: boolean
  cancellation_deadline?: string
}

const STATUS: Record<string, { label: string; cls: string }> = {
  waiting: { label: "در انتظار", cls: "bg-info-soft text-info" },
  preparing: { label: "در حال آماده‌سازی", cls: "bg-warning-soft text-warning" },
  ready_to_pickup: { label: "آماده تحویل", cls: "bg-success-soft text-success" },
  picked_up: { label: "تحویل شده", cls: "bg-muted text-muted-foreground" },
  not_picked_up: { label: "تحویل نگرفته", cls: "bg-destructive-soft text-destructive" },
  pending_payment: { label: "در انتظار پرداخت", cls: "bg-accent text-accent-foreground" },
  cancelled: { label: "لغو شده", cls: "bg-destructive-soft text-destructive" },
}

/* ---------- Sheet / Modal Component ---------- */
function Sheet({
  open,
  onClose,
  children,
  className,
}: {
  open: boolean
  onClose: () => void
  children: ReactNode
  className?: string
}) {
  // Lock body scroll when modal is open to prevent background bleed and lag
  useEffect(() => {
    if (open) {
      const originalOverflow = document.body.style.overflow
      const originalTouchAction = document.body.style.touchAction
      document.body.style.overflow = "hidden"
      document.body.style.touchAction = "none"
      return () => {
        document.body.style.overflow = originalOverflow
        document.body.style.touchAction = originalTouchAction
      }
    }
  }, [open])

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18, ease: "easeOut" }}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 sm:items-center p-0 sm:p-4 touch-none select-none"
          onClick={onClose}
        >
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 32, stiffness: 350, mass: 0.8 }}
            style={{ willChange: "transform", transform: "translateZ(0)" }}
            className={cn(
              "glass-strong w-full max-h-[88vh] flex flex-col rounded-t-[2.2rem] sm:w-[460px] sm:rounded-[2rem] shadow-2xl border border-glass-border overflow-hidden overscroll-contain",
              className
            )}
            onClick={(e) => e.stopPropagation()}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

/* ---------- Trust Card Component ---------- */
function TrustCard({
  score,
  recoveryDays,
}: {
  score: number
  recoveryDays?: number | null
}) {
  const tone =
    score > 5
      ? ["عالی", "bg-success-soft text-success", "text-success"]
      : score > 0
      ? ["خوب", "bg-success-soft text-success", "text-success"]
      : score === 0
      ? ["خنثی", "bg-warning-soft text-warning", "text-warning"]
      : ["محدود", "bg-destructive-soft text-destructive", "text-destructive"]

  const pct = Math.max(4, Math.min(100, 50 + score * 2.5))
  const rules = [
    ["+", "افزایش امتیاز", "هر ۱۰۰٬۰۰۰ تومان مجموع پرداختی‌های موفق", "۱+", "bg-success-soft text-success"],
    ["−", "کاهش امتیاز", "عدم تحویل غذا هنگام رزرو با ژتون/فیش", "۱۰-", "bg-destructive-soft text-destructive"],
    ["↺", "رفع مسدودیت", "مراجعه به مدیریت جهت صفر کردن امتیاز منفی", "توسط مدیر", "bg-warning-soft text-warning"],
  ]

  return (
    <div className="glass mx-auto max-w-xl rounded-[1.75rem] p-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="grid size-11 place-items-center rounded-2xl bg-brand text-primary-foreground shadow-glow">
            <ShieldCheck className="size-5" />
          </div>
          <div>
            <div className="flex items-center gap-1">
              <h3 className="font-bold">امتیاز اعتبار</h3>
              <Popover>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    className="text-primary hover:opacity-80 transition cursor-pointer"
                    aria-label="توضیح امتیاز"
                  >
                    <Info className="size-4" />
                  </button>
                </PopoverTrigger>
                <PopoverContent dir="rtl" className="glass-strong w-80 rounded-2xl p-4 shadow-xl border border-glass-border">
                  <h4 className="mb-2 font-bold text-primary">امتیاز اعتبار چیست؟</h4>
                  <p className="mb-3 text-xs leading-6 text-muted-foreground">
                    میزان اعتماد سیستم به شما بر اساس تحویل غذا و پرداخت‌های موفق. در صورت منفی بودن امتیاز، امکان استفاده از ژتون مسدود شده و جهت صفر کردن امتیاز باید به مدیریت مراجعه نمایید (ثبت سفارش آزاد با پرداخت کامل در هر امتیازی امکان‌پذیر است).
                  </p>
                  <div className="space-y-2">
                    {rules.map(([i, t, d, v, c]) => (
                      <div key={t} className="flex items-center gap-2 rounded-xl bg-glass p-2">
                        <span className={cn("grid size-7 place-items-center rounded-full text-sm font-bold", c)}>
                          {i}
                        </span>
                        <div className="flex-1">
                          <div className="text-xs font-semibold">{t}</div>
                          <div className="text-[0.7rem] text-muted-foreground">{d}</div>
                        </div>
                        <span className={cn("rounded-full px-2 py-0.5 text-[0.7rem] font-bold", c)}>
                          {v}
                        </span>
                      </div>
                    ))}
                  </div>
                </PopoverContent>
              </Popover>
            </div>
            <p className="text-xs text-muted-foreground">وضعیت حساب شما</p>
          </div>
        </div>
        <span className={cn("rounded-full px-3 py-1 text-xs font-semibold", tone[1])}>
          {tone[0]}
        </span>
      </div>
      <div className="mt-5 flex items-end justify-between">
        <span className="text-sm text-muted-foreground">امتیاز فعلی</span>
        <div className="text-left">
          <span className={cn("text-3xl font-extrabold", tone[2])}>{toPersianDigits(score)}</span>
        </div>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
        <div className="h-full rounded-full bg-brand transition-all duration-500" style={{ width: `${pct}%` }} />
      </div>

      {score < 0 && (
        <div className="mt-3.5 rounded-2xl bg-destructive-soft border border-destructive/20 p-3 text-xs text-destructive flex items-start gap-2.5 leading-relaxed">
          <AlertCircle className="size-4 shrink-0 mt-0.5" />
          <span>
            امکان استفاده از ژتون به دلیل امتیاز منفی مسدود شده است. جهت صفر کردن امتیاز منفی، لطفاً به مدیریت سلف مراجعه فرمایید. (ثبت سفارش آزاد با پرداخت کامل همچنان امکان‌پذیر است)
          </span>
        </div>
      )}
    </div>
  )
}

/* ---------- Main Dashboard Component ---------- */
export default function StudentDashboard() {
  const router = useRouter()
  const { user, logout } = useAuth()

  const [selectedDate, setSelectedDate] = useState<Date>(new Date())
  const [selectedMeal, setSelectedMeal] = useState<"lunch" | "dinner">("lunch")
  const [activeTab, setActiveTab] = useState<"menu" | "orders">("menu")
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null)

  const [dailyMenu, setDailyMenu] = useState<DailyMenu | null>(null)
  const [reservations, setReservations] = useState<Reservation[]>([])
  const [voucherTypes, setVoucherTypes] = useState<VoucherType[]>([])
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null)

  const [selectedFood, setSelectedFood] = useState<MenuItem | null>(null)
  const [selectedTimeSlot, setSelectedTimeSlot] = useState<number | null>(null)
  const [selectedVoucherId, setSelectedVoucherId] = useState<number | null>(null)
  const [selectedExtraVoucherId, setSelectedExtraVoucherId] = useState<number | null>(null)
  const [isExtraVoucherEnabled, setIsExtraVoucherEnabled] = useState(false)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [isPaymentDialogOpen, setIsPaymentDialogOpen] = useState(false)
  const [isPaymentProcessing, setIsPaymentProcessing] = useState(false)
  const [walletBalance, setWalletBalance] = useState<number>(0)
  const [isWalletModalOpen, setIsWalletModalOpen] = useState(false)
  const [cancellingOrder, setCancellingOrder] = useState<Reservation | null>(null)
  const [isCancellingOrder, setIsCancellingOrder] = useState(false)

  const [copiedId, setCopiedId] = useState<number | null>(null)

  /* ---------- Data Fetching ---------- */
  const fetchUserProfile = useCallback(async () => {
    try {
      const userResponse = await api.get(createApiUrl(API_ROUTES.ME))
      if (typeof userResponse.data?.wallet_balance === "number") {
        setWalletBalance(userResponse.data.wallet_balance)
      }
      try {
        const trustScoreResponse = await api.get(createApiUrl(API_ROUTES.GET_TRUST_SCORE))
        const trustData = trustScoreResponse.data
        setUserProfile({
          ...userResponse.data,
          trust_score: trustData.trust_score,
          trust_score_recovery_days: trustData.recovery_info?.estimated_days || null,
          trust_score_data: trustData,
        })
      } catch (trustError) {
        console.error("Error fetching trust score", trustError)
        setUserProfile(userResponse.data)
      }
    } catch (error) {
      console.error("Error fetching user profile", error)
    }
  }, [])

  const fetchDailyMenu = useCallback(async () => {
    try {
      const formattedDate = new DateObject(selectedDate).format("YYYY-MM-DD")
      const response = await api.get(createApiUrl(API_ROUTES.GET_DAILY_MENU), {
        params: {
          date: formattedDate,
          meal_type: selectedMeal,
        },
      })
      setDailyMenu(response.data)
    } catch (error) {
      console.error("Error fetching daily menu:", error)
      setDailyMenu(null)
    }
  }, [selectedDate, selectedMeal])

  const fetchVoucherTypes = useCallback(async () => {
    try {
      const response = await api.get(createApiUrl(API_ROUTES.GET_VOUCHER_TYPES))
      setVoucherTypes(response.data)
    } catch (error) {
      console.error("Error fetching voucher types:", error)
      setVoucherTypes([])
    }
  }, [])

  const fetchReservations = useCallback(async () => {
    try {
      const response = await api.get(createApiUrl(API_ROUTES.GET_STUDENT_ORDERS))
      setReservations(response.data)
    } catch (error) {
      console.error("Error fetching reservations:", error)
      setReservations([])
    }
  }, [])

  useEffect(() => {
    fetchDailyMenu()
    fetchReservations()
    fetchVoucherTypes()
    fetchUserProfile()
  }, [fetchDailyMenu, fetchReservations, fetchVoucherTypes, fetchUserProfile])

  // Refresh reservations on window focus & custom tab events
  useEffect(() => {
    const handleFocus = () => {
      fetchReservations()
    }
    const handleSwitchToOrders = () => {
      setActiveTab("orders")
    }

    window.addEventListener("focus", handleFocus)
    window.addEventListener("switch-to-orders-tab", handleSwitchToOrders)

    return () => {
      window.removeEventListener("focus", handleFocus)
      window.removeEventListener("switch-to-orders-tab", handleSwitchToOrders)
    }
  }, [fetchReservations])

  // Battery-efficient periodic check for active orders only (waiting/preparing)
  useEffect(() => {
    const hasActiveOrders = reservations.some(
      (r) => r.status === "waiting" || r.status === "preparing"
    )
    if (!hasActiveOrders) return

    const interval = setInterval(() => {
      fetchReservations()
    }, 25000)

    return () => clearInterval(interval)
  }, [reservations, fetchReservations])

  /* ---------- Menu Categories & Filtering ---------- */
  const categories = useMemo(() => {
    if (!dailyMenu?.items) return []
    const map = new Map<number, string>()
    dailyMenu.items.forEach((item) => {
      if (item.food?.category_id && item.food?.category_name) {
        map.set(item.food.category_id, item.food.category_name)
      }
    })
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }))
  }, [dailyMenu])

  const menuItems = useMemo(() => {
    if (!dailyMenu?.items) return []
    return dailyMenu.items.filter(
      (item) => selectedCategory === null || item.food.category_id === selectedCategory
    )
  }, [dailyMenu, selectedCategory])

  /* ---------- Pricing Calculations ---------- */
  const calculateTotalPrice = useCallback(() => {
    if (!selectedFood) return 0
    let totalPrice = Number(selectedFood.food.price)
    if (selectedVoucherId) {
      const vt = voucherTypes.find((v) => v.id === selectedVoucherId)
      if (vt) {
        totalPrice -= Number(vt.discount_amount)
      }
    }
    if (isExtraVoucherEnabled && selectedExtraVoucherId) {
      const extVt = voucherTypes.find((v) => v.id === selectedExtraVoucherId)
      if (extVt) {
        totalPrice -= Number(extVt.discount_amount)
      }
    }
    return Math.max(0, totalPrice)
  }, [selectedFood, selectedVoucherId, isExtraVoucherEnabled, selectedExtraVoucherId, voucherTypes])

  const selectedVoucher = useMemo(() => {
    if (!selectedVoucherId) return null
    return voucherTypes.find((v) => v.id === selectedVoucherId) || null
  }, [selectedVoucherId, voucherTypes])

  const selectedExtraVoucher = useMemo(() => {
    if (!isExtraVoucherEnabled || !selectedExtraVoucherId) return null
    return voucherTypes.find((v) => v.id === selectedExtraVoucherId) || null
  }, [isExtraVoucherEnabled, selectedExtraVoucherId, voucherTypes])

  const voucherDiscount = useMemo(() => {
    return selectedVoucher ? Number(selectedVoucher.discount_amount) : 0
  }, [selectedVoucher])

  const extraVoucherDiscount = useMemo(() => {
    return selectedExtraVoucher ? Number(selectedExtraVoucher.discount_amount) : 0
  }, [selectedExtraVoucher])

  const surplusAmount = useMemo(() => {
    if (!selectedFood) return 0
    const foodPrice = Number(selectedFood.food.price)
    const totalDiscount = voucherDiscount + (isExtraVoucherEnabled ? extraVoucherDiscount : 0)
    return Math.max(0, totalDiscount - foodPrice)
  }, [selectedFood, voucherDiscount, isExtraVoucherEnabled, extraVoucherDiscount])

  /* ---------- Dialog & Order Handlers ---------- */
  const handleOpenFood = (item: MenuItem) => {
    const validTimeSlots = (item.time_slots || [])
      .filter((slot) => slot !== null)
      .sort((a, b) => a.start_time.localeCompare(b.start_time))

    setSelectedFood({
      ...item,
      time_slots: validTimeSlots,
    })
    const firstAvailableSlot = validTimeSlots.find((s) => s.capacity === undefined || s.capacity > 0)
    setSelectedTimeSlot(firstAvailableSlot ? firstAvailableSlot.id : null)
    setSelectedVoucherId(null)
    setSelectedExtraVoucherId(null)
    setIsExtraVoucherEnabled(false)
    setIsDialogOpen(true)
  }

  const handleConfirmSelection = () => {
    if (!selectedFood || !selectedTimeSlot) {
      toast.error("لطفاً یک بازه زمانی انتخاب کنید")
      return
    }

    const canUseVouchers =
      userProfile?.trust_score_data?.can_use_vouchers ??
      (userProfile?.trust_score !== undefined ? userProfile.trust_score >= 0 : true)

    if (!canUseVouchers && (selectedVoucherId || selectedExtraVoucherId)) {
      toast.error("به دلیل امتیاز اعتبار منفی، امکان استفاده از ژتون وجود ندارد")
      return
    }

    if (selectedVoucherId) {
      const allowed = selectedFood.food.allowed_vouchers || []
      const isAllowed = allowed.some((v) => v.id === selectedVoucherId)
      if (!isAllowed) {
        toast.error("این غذا از ژتون انتخاب‌شده پشتیبانی نمی‌کند")
        return
      }
    }

    if (isExtraVoucherEnabled && selectedExtraVoucherId) {
      if (!selectedVoucherId) {
        toast.error("استفاده از فیش اضافه تنها همراه با فیش اول امکان‌پذیر است")
        return
      }
      const allowedExtra = selectedFood.food.allowed_extra_vouchers || []
      const isAllowed = allowedExtra.some((v) => v.id === selectedExtraVoucherId)
      if (!isAllowed) {
        toast.error("این غذا از فیش اضافه انتخاب‌شده پشتیبانی نمی‌کند")
        return
      }
    }

    setIsDialogOpen(false)
    setIsPaymentDialogOpen(true)
  }

  const handlePayment = async () => {
    if (!selectedFood || !selectedTimeSlot) {
      toast.error("لطفاً یک غذا و یک بازه زمانی برای دریافت غذا انتخاب کنید")
      return
    }

    setIsPaymentProcessing(true)

    try {
      const callbackUrl = `${window.location.origin}/payment/verify`
      const totalPrice = calculateTotalPrice()

      const orderResponse = await api.post(createApiUrl(API_ROUTES.PLACE_ORDER), {
        food: selectedFood.food.id,
        time_slot: selectedTimeSlot,
        meal_type: selectedMeal,
        reserved_date: new DateObject(selectedDate).format("YYYY-MM-DD"),
        voucher_type: selectedVoucherId,
        extra_voucher_type: isExtraVoucherEnabled ? selectedExtraVoucherId : null,
        has_voucher: Boolean(selectedVoucherId),
        has_extra_voucher: isExtraVoucherEnabled && Boolean(selectedExtraVoucherId),
      })

      if (totalPrice === 0) {
        toast.success("سفارش با موفقیت ثبت شد")
        setIsPaymentProcessing(false)
        setIsPaymentDialogOpen(false)
        setSelectedFood(null)
        setActiveTab("orders")
        fetchReservations()
        return
      }

      const paymentResponse = await api.post(createApiUrl(API_ROUTES.PAYMENT_REQUEST), {
        amount: totalPrice,
        callback_url: callbackUrl,
        reservation_id: orderResponse.data.id,
      })

      if (paymentResponse.status === 201) {
        window.location.href = paymentResponse.data.redirect_url
      } else {
        toast.error("خطا در ایجاد درخواست پرداخت. لطفاً دوباره تلاش کنید")
        setIsPaymentProcessing(false)
      }
    } catch (error: unknown) {
      const isAxiosError = (
        err: unknown
      ): err is { response?: { data?: { message?: string; non_field_errors?: string[] } } } => {
        return typeof err === "object" && err !== null && "response" in err
      }

      if (
        isAxiosError(error) &&
        error.response?.data?.non_field_errors?.[0] ===
          "You already have a reservation for this date and meal type."
      ) {
        toast.error("شما قبلاً سفارشی برای این تاریخ و وعده داشته اید")
        setIsPaymentProcessing(false)
        return
      }

      console.error("Error in payment process:", error)
      const errorMessage =
        error instanceof Error
          ? error.message
          : isAxiosError(error)
          ? error.response?.data?.message || "خطا در پرداخت"
          : "خطا در فرآیند پرداخت. لطفاً دوباره تلاش کنید"
      toast.error(errorMessage)
      setIsPaymentProcessing(false)
    }
  }

  const handlePaymentWithWallet = async () => {
    if (!selectedFood || !selectedTimeSlot) {
      toast.error("لطفاً یک غذا و یک بازه زمانی برای دریافت غذا انتخاب کنید")
      return
    }

    setIsPaymentProcessing(true)

    try {
      const orderResponse = await api.post(createApiUrl(API_ROUTES.PLACE_ORDER), {
        food: selectedFood.food.id,
        time_slot: selectedTimeSlot,
        meal_type: selectedMeal,
        reserved_date: new DateObject(selectedDate).format("YYYY-MM-DD"),
        voucher_type: selectedVoucherId,
        extra_voucher_type: isExtraVoucherEnabled ? selectedExtraVoucherId : null,
        has_voucher: Boolean(selectedVoucherId),
        has_extra_voucher: isExtraVoucherEnabled && Boolean(selectedExtraVoucherId),
      })

      const walletPayRes = await api.post(createApiUrl(API_ROUTES.WALLET_PAY_ORDER), {
        reservation_id: orderResponse.data.id,
      })

      if (walletPayRes.data.success) {
        toast.success("سفارش با موفقیت ثبت و از کیف پول پرداخت گردید")
        if (typeof walletPayRes.data.balance === "number") {
          setWalletBalance(walletPayRes.data.balance)
        }
        setIsPaymentProcessing(false)
        setIsPaymentDialogOpen(false)
        setSelectedFood(null)
        setActiveTab("orders")
        fetchReservations()
        fetchUserProfile()
        return
      }
    } catch (error: unknown) {
      const isAxiosError = (
        err: unknown
      ): err is { response?: { data?: { error?: string; message?: string; non_field_errors?: string[] } } } => {
        return typeof err === "object" && err !== null && "response" in err
      }

      if (
        isAxiosError(error) &&
        error.response?.data?.non_field_errors?.[0] ===
          "You already have a reservation for this date and meal type."
      ) {
        toast.error("شما قبلاً سفارشی برای این تاریخ و وعده داشته اید")
        setIsPaymentProcessing(false)
        return
      }

      console.error("Error in wallet payment process:", error)
      const errorMessage =
        error instanceof Error
          ? error.message
          : isAxiosError(error)
          ? error.response?.data?.error || error.response?.data?.message || "خطا در پرداخت با کیف پول"
          : "خطا در فرآیند پرداخت"
      toast.error(errorMessage)
      setIsPaymentProcessing(false)
    }
  }

  const handlePayPendingWithWallet = async (reservationId: number) => {
    setIsPaymentProcessing(true)
    try {
      const res = await api.post(createApiUrl(API_ROUTES.WALLET_PAY_ORDER), {
        reservation_id: reservationId,
      })
      if (res.data.success) {
        toast.success("سفارش با موفقیت از کیف پول پرداخت شد")
        if (typeof res.data.balance === "number") {
          setWalletBalance(res.data.balance)
        }
        fetchReservations()
        fetchUserProfile()
      }
    } catch (error: unknown) {
      console.error("Error paying pending order with wallet:", error)
      const isAxiosError = (
        err: unknown
      ): err is { response?: { data?: { error?: string; message?: string } } } => {
        return typeof err === "object" && err !== null && "response" in err
      }
      const msg = isAxiosError(error)
        ? error.response?.data?.error || error.response?.data?.message || "خطا در پرداخت با کیف پول"
        : "خطا در پرداخت سفارش"
      toast.error(msg)
    } finally {
      setIsPaymentProcessing(false)
    }
  }

  const handlePaymentForOrder = async (reservation: Reservation) => {
    setIsPaymentProcessing(true)
    try {
      const response: { data: unknown } = await api.post(
        createApiUrl(API_ROUTES.PAYMENT_REQUEST),
        {
          reservation_id: reservation.id,
          amount: Math.round(reservation.price),
          callback_url: `${window.location.origin}/payment/verify`,
        }
      )
      window.location.href = (response.data as { redirect_url: string }).redirect_url
    } catch (error) {
      console.error("Error processing payment:", error)
      toast.error("خطا در پرداخت سفارش")
      setIsPaymentProcessing(false)
    }
  }

  const handleConfirmCancelReservation = async (reservationId: number) => {
    setIsCancellingOrder(true)
    try {
      const res = await api.delete(createApiUrl(API_ROUTES.CANCEL_RESERVATION(String(reservationId))))
      toast.success(res.data?.message || "سفارش با موفقیت لغو شد")
      if (typeof res.data?.wallet_balance === "number") {
        setWalletBalance(res.data.wallet_balance)
      }
      setCancellingOrder(null)
      fetchReservations()
      fetchUserProfile()
    } catch (error: unknown) {
      console.error("Error cancelling reservation:", error)
      const isAxiosError = (
        err: unknown
      ): err is { response?: { data?: { error?: string; message?: string } } } => {
        return typeof err === "object" && err !== null && "response" in err
      }
      const msg = isAxiosError(error)
        ? error.response?.data?.error || error.response?.data?.message || "خطا در لغو سفارش"
        : "خطا در لغو سفارش"
      toast.error(msg)
    } finally {
      setIsCancellingOrder(false)
    }
  }

  const copyToClipboard = (o: Reservation) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(String(o.delivery_code))
    }
    setCopiedId(o.id)
    toast.success("کد تحویل کپی شد")
    setTimeout(() => setCopiedId(null), 1500)
  }

  const handleLogout = async () => {
    try {
      await logout()
      toast.success("با موفقیت از حساب کاربری خارج شدید")
    } catch (error) {
      console.error("Error logging out:", error)
      toast.error("خطا در خروج از حساب کاربری")
    }
  }

  const trustScore = userProfile?.trust_score ?? 0
  const recoveryDays = userProfile?.trust_score_recovery_days ?? null

  const studentFullName = useMemo(() => {
    const fn = (userProfile?.first_name || userProfile?.student?.first_name || user?.first_name || "").trim()
    const ln = (userProfile?.last_name || userProfile?.student?.last_name || user?.last_name || "").trim()
    const full = `${fn} ${ln}`.trim()
    return full || "پروفایل"
  }, [userProfile, user])

  return (
    <div dir="rtl" className="relative min-h-screen pb-16 font-sans text-foreground">
      {/* Fixed static background layer: eliminates all background jumping/shifting between tabs */}
      <div className="fixed inset-0 -z-10 pointer-events-none bg-page" aria-hidden="true" />
      <Toaster position="top-center" />

      {/* Header */}
      <header className="sticky top-0 z-40 px-2 sm:px-4 pt-3 sm:pt-4">
        <div className="glass mx-auto flex max-w-6xl items-center justify-between rounded-full px-3 sm:px-4 py-2 sm:py-2.5">
          {/* Logo & Brand */}
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
            <div className="relative size-8 sm:size-9 shrink-0 drop-shadow-sm">
              <Image
                src="/images/javanfoods_logo.png"
                alt="رستوران جوان"
                fill
                className="object-contain"
                priority
              />
            </div>
            <span className="font-extrabold text-sm sm:text-base text-foreground tracking-tight truncate">
              رستوران جوان
            </span>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Wallet Quick Widget */}
            <Button
              variant="glass"
              size="sm"
              className="gap-1.5 h-8 sm:h-9 px-2 sm:px-3 rounded-full hover:bg-orange-500/10 cursor-pointer border-orange-500/20 text-foreground transition-all duration-200"
              onClick={() => setIsWalletModalOpen(true)}
              title="کیف پول من - شارژ و گردش حساب"
            >
              <div className="size-5 rounded-full bg-gradient-to-br from-amber-500 to-orange-600 text-white flex items-center justify-center shrink-0 shadow-2xs">
                <Wallet className="size-3" />
              </div>
              <span className="text-xs font-black font-mono">
                {formatPersianPrice(walletBalance)}
              </span>
              <span className="text-[10px] text-muted-foreground font-medium hidden sm:inline">
                تومان
              </span>
              <Plus className="size-3 text-orange-500 -mr-0.5" />
            </Button>

            {/* Notification Center */}
            <NotificationCenter
              reservations={reservations}
              onViewOrders={() => setActiveTab("orders")}
            />

            {/* PWA Install */}
            <Button
              variant="glass"
              size="sm"
              className="gap-1.5 text-orange-500 hover:text-orange-600 size-8 sm:size-auto sm:px-3 p-0 sm:py-1.5 rounded-full"
              onClick={() => {
                window.dispatchEvent(new CustomEvent("open-pwa-install"))
              }}
              title="نصب نسخه وب‌اپلیکیشن (PWA)"
            >
              <Download className="size-4" />
              <span className="hidden md:inline text-xs font-medium">نصب برنامه</span>
            </Button>

            {/* Profile Dropdown Menu */}
            <DropdownMenu dir="rtl">
              <DropdownMenuTrigger asChild>
                <Button
                  variant="glass"
                  size="sm"
                  className="gap-2 h-8 sm:h-9 px-2 sm:px-3 rounded-full hover:bg-orange-500/10 cursor-pointer transition-all duration-200"
                >
                  <div className="size-6 rounded-full bg-gradient-to-br from-orange-400 to-amber-500 text-white flex items-center justify-center font-bold text-xs shadow-xs shrink-0">
                    <User className="size-3.5 text-white" />
                  </div>
                  <span className="hidden sm:inline text-xs font-semibold text-foreground">
                    {studentFullName}
                  </span>
                  <ChevronDown className="size-3.5 text-muted-foreground opacity-70" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                sideOffset={8}
                className="w-64 rounded-2xl p-2 z-50 text-foreground bg-white/85 dark:bg-neutral-900/85 backdrop-blur-2xl border border-white/60 dark:border-white/10 shadow-2xl modal-glass"
              >
                <div className="px-3 py-2.5 mb-1.5 rounded-xl bg-orange-500/10 border border-orange-500/15 flex items-center gap-2.5">
                  <div className="size-9 rounded-xl bg-gradient-to-br from-orange-500 to-amber-500 text-white flex items-center justify-center font-bold text-sm shadow-xs shrink-0">
                    <User className="size-4 text-white" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-foreground truncate">
                      {studentFullName}
                    </p>
                  </div>
                </div>

                <DropdownMenuSeparator className="bg-black/5 dark:bg-white/10 my-1" />

                <DropdownMenuItem
                  onClick={() => router.push("/edit-profile")}
                  className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-orange-500/10 cursor-pointer focus:bg-orange-500/10"
                >
                  <div className="size-8 rounded-lg bg-orange-500/10 text-orange-600 flex items-center justify-center shrink-0">
                    <User className="size-4" />
                  </div>
                  <div className="flex-1 text-right">
                    <span className="text-xs font-bold text-foreground block">پروفایل کاربری</span>
                    <span className="text-[10px] text-muted-foreground block">مشاهده و ویرایش اطلاعات حساب</span>
                  </div>
                </DropdownMenuItem>

                <DropdownMenuItem
                  onClick={() => setIsWalletModalOpen(true)}
                  className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-orange-500/10 cursor-pointer focus:bg-orange-500/10"
                >
                  <div className="size-8 rounded-lg bg-gradient-to-br from-amber-500 to-orange-600 text-white flex items-center justify-center shrink-0 shadow-2xs">
                    <Wallet className="size-4" />
                  </div>
                  <div className="flex-1 text-right">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-foreground">کیف پول من</span>
                      <span className="text-xs font-black text-orange-600 dark:text-orange-400 font-mono">
                        {formatPersianPrice(walletBalance)} ت
                      </span>
                    </div>
                    <span className="text-[10px] text-muted-foreground block">افزایش موجودی و مشاهده گردش حساب</span>
                  </div>
                </DropdownMenuItem>

                <DropdownMenuItem
                  onClick={() => router.push("/payment/history")}
                  className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-emerald-500/10 cursor-pointer focus:bg-emerald-500/10"
                >
                  <div className="size-8 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0">
                    <CreditCard className="size-4" />
                  </div>
                  <div className="flex-1 text-right">
                    <span className="text-xs font-bold text-foreground block">تاریخچه پرداخت‌ها</span>
                    <span className="text-[10px] text-muted-foreground block">گزارش تراکنش‌ها و شارژ کیف پول</span>
                  </div>
                </DropdownMenuItem>

                <DropdownMenuSeparator className="bg-black/5 dark:bg-white/10 my-1" />

                <DropdownMenuItem
                  onClick={handleLogout}
                  className="flex items-center gap-3 p-2.5 rounded-xl text-red-600 hover:bg-red-500/10 focus:bg-red-500/10 cursor-pointer"
                >
                  <div className="size-8 rounded-lg bg-red-500/10 text-red-600 flex items-center justify-center shrink-0">
                    <LogOut className="size-4" />
                  </div>
                  <div className="flex-1 text-right">
                    <span className="text-xs font-bold text-red-600 block">خروج از حساب</span>
                    <span className="text-[10px] text-red-500/70 block">اتمام نشست و خروج از برنامه</span>
                  </div>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="mx-auto mt-6 max-w-6xl space-y-6 px-4">
        {/* Trust Card */}
        <TrustCard score={trustScore} recoveryDays={recoveryDays} />

        {/* Controls: Date Picker & Meal Switcher */}
        <section className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <InteractiveDateSlider
            selectedDate={selectedDate}
            onChange={setSelectedDate}
          />

          <div className="glass flex rounded-full p-1.5">
            {([["lunch", "ناهار", Sun], ["dinner", "شام", Moon]] as const).map(([k, l, I]) => {
              const isActive = selectedMeal === k
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => setSelectedMeal(k)}
                  className={cn(
                    "relative flex flex-1 items-center justify-center gap-1.5 rounded-full px-5 py-2 text-sm font-medium transition-colors cursor-pointer",
                    isActive
                      ? "text-primary-foreground font-bold"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {isActive && (
                    <motion.div
                      layoutId="activeMealPill"
                      className="absolute inset-0 rounded-full bg-brand shadow-glow"
                      transition={{ type: "spring", stiffness: 450, damping: 32 }}
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-1.5">
                    <I className="size-4" />
                    {l}
                  </span>
                </button>
              )
            })}
          </div>
        </section>

        {/* Navigation Tabs */}
        <div className="glass relative mx-auto flex max-w-md rounded-full p-1.5 shadow-glass backdrop-blur-xl">
          {([["menu", "منوی غذا", Utensils], ["orders", "سفارش‌های من", ShoppingBag]] as const).map(
            ([k, l, I]) => {
              const isActive = activeTab === k
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => setActiveTab(k)}
                  className={cn(
                    "relative flex flex-1 items-center justify-center gap-2 rounded-full py-2.5 text-sm font-semibold transition-all cursor-pointer z-10",
                    isActive
                      ? "text-orange-600 dark:text-orange-400 font-bold"
                      : "text-foreground/60 hover:text-foreground font-medium"
                  )}
                >
                  {isActive && (
                    <motion.div
                      layoutId="activeTabPill"
                      className="absolute inset-0 rounded-full bg-white/95 dark:bg-neutral-900/90 shadow-sm border border-orange-500/20 -z-10"
                      transition={{ type: "spring", stiffness: 450, damping: 32 }}
                    />
                  )}
                  <span className="flex items-center gap-2">
                    <I
                      className={cn(
                        "size-4 transition-colors",
                        isActive ? "text-orange-600 dark:text-orange-400" : "text-foreground/50"
                      )}
                    />
                    {l}
                    {k === "orders" && reservations.length > 0 && (
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[0.7rem] font-bold transition-all",
                          isActive
                            ? "bg-brand text-white shadow-glow"
                            : "bg-orange-100/80 text-orange-700 dark:bg-neutral-800 dark:text-orange-400"
                        )}
                      >
                        {toPersianDigits(reservations.length)}
                      </span>
                    )}
                  </span>
                </button>
              )
            }
          )}
        </div>

        {/* Tab Content with Smooth Transition */}
        <AnimatePresence mode="wait">
          {activeTab === "menu" ? (
            <motion.section
              key={`menu-${selectedMeal}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.22, ease: "easeOut" }}
              className="space-y-4"
            >
            {categories.length > 0 && (
              <div className="flex gap-2 overflow-x-auto pb-1 overscroll-x-contain [touch-action:pan-x] custom-scrollbar">
                <button
                  type="button"
                  onClick={() => setSelectedCategory(null)}
                  className={cn(
                    "shrink-0 rounded-full px-4 py-1.5 text-sm transition cursor-pointer",
                    selectedCategory === null
                      ? "bg-brand text-primary-foreground shadow-glow"
                      : "glass text-muted-foreground hover:text-foreground"
                  )}
                >
                  همه
                </button>
                {categories.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelectedCategory(c.id)}
                    className={cn(
                      "shrink-0 rounded-full px-4 py-1.5 text-sm transition cursor-pointer",
                      selectedCategory === c.id
                        ? "bg-brand text-primary-foreground shadow-glow"
                        : "glass text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {c.name}
                  </button>
                ))}
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {menuItems.map((item) => {
                const hasVouchers =
                  (item.food.allowed_vouchers && item.food.allowed_vouchers.length > 0) ||
                  item.food.supports_extra_voucher
                return (
                  <article
                    key={item.id}
                    className="glass group overflow-hidden rounded-[1.75rem] p-2 transition-transform duration-200 sm:hover:-translate-y-1 [content-visibility:auto] [contain-intrinsic-size:0_320px] [contain:paint_layout] [transform:translateZ(0)]"
                  >
                    <div className="relative aspect-[4/3] overflow-hidden rounded-[1.4rem]">
                      <FoodImage
                        src={item.food.image_url}
                        alt={item.food.name}
                        fill
                        className="size-full object-cover sm:transition-transform sm:duration-500 sm:group-hover:scale-105"
                      />
                      {item.food.category_name && (
                        <span className="absolute right-3 top-3 rounded-full bg-black/50 text-white backdrop-blur-xs px-2.5 py-1 text-xs font-medium border border-white/20 shadow-xs">
                          {item.food.category_name}
                        </span>
                      )}
                      {hasVouchers && (
                        <span className="absolute left-3 top-3 flex items-center gap-1 rounded-full bg-brand px-2.5 py-1 text-[0.7rem] text-primary-foreground shadow-sm">
                          <Ticket className="size-3" />
                          ژتون
                        </span>
                      )}
                      {!item.is_available && (
                        <div className="absolute inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center">
                          <span className="rounded-full bg-destructive px-3 py-1 text-xs font-bold text-destructive-foreground">
                            ناموجود
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="flex items-center justify-between p-3">
                      <div>
                        <h3 className="font-bold">{item.food.name}</h3>
                        <p className="mt-1 text-sm text-muted-foreground">
                          <span className="font-bold text-primary">
                            {formatPersianPrice(item.food.price)}
                          </span>{" "}
                          تومان
                        </p>
                        {item.is_available && item.daily_capacity !== undefined && (
                          <p className="mt-0.5 text-[0.7rem] text-muted-foreground">
                            ظرفیت: {toPersianDigits(item.daily_capacity)}
                          </p>
                        )}
                      </div>
                      <Button
                        variant="brand"
                        disabled={!item.is_available}
                        onClick={() => handleOpenFood(item)}
                      >
                        رزرو
                      </Button>
                    </div>
                  </article>
                )
              })}
            </div>

            {menuItems.length === 0 && (
              <div className="glass rounded-[1.75rem] p-12 text-center col-span-full">
                <div className="mx-auto mb-4 grid size-16 place-items-center rounded-3xl bg-glass-strong text-muted-foreground">
                  <Utensils className="size-8" />
                </div>
                <h3 className="text-lg font-bold">غذایی در این بخش موجود نیست</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  لطفاً تاریخ یا وعده دیگری را انتخاب فرمایید.
                </p>
              </div>
            )}
          </motion.section>
        ) : (
          /* Tab Content: Orders */
          <motion.section
            key="orders"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className="grid gap-4 md:grid-cols-2"
          >
            {[...reservations]
              .sort((a, b) => new Date(b.reserved_date).getTime() - new Date(a.reserved_date).getTime())
              .map((o) => {
                const statusInfo = STATUS[o.status] || {
                  label: o.status,
                  cls: "bg-muted text-muted-foreground",
                }
                const formattedDate = new Intl.DateTimeFormat("fa-IR", {
                  weekday: "short",
                  day: "numeric",
                  month: "long",
                }).format(new Date(o.reserved_date))
                const timeSlotText = o.time_slot
                  ? `${toPersianDigits(o.time_slot.start_time.slice(0, 5))} - ${toPersianDigits(
                      o.time_slot.end_time.slice(0, 5)
                    )}`
                  : "زمان نامشخص"

                return (
                  <article key={o.id} className="glass rounded-[1.75rem] p-4 [contain:paint_layout] [transform:translateZ(0)]">
                    <div className="flex gap-3">
                      <div className="relative size-20 shrink-0 overflow-hidden rounded-2xl">
                        <FoodImage
                          src={o.food.image_url}
                          alt={o.food.name}
                          fill
                          className="size-full object-cover"
                        />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-bold">{o.food.name}</h3>
                          <span
                            className={cn(
                              "shrink-0 rounded-full px-2.5 py-1 text-[0.7rem] font-semibold",
                              statusInfo.cls
                            )}
                          >
                            {statusInfo.label}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {formattedDate} · {o.meal_type === "dinner" ? "شام" : "ناهار"}
                        </p>
                        <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                          <Clock className="size-3.5" />
                          {timeSlotText}
                        </p>
                        {o.reservation_number && (
                          <p className="mt-0.5 text-[0.7rem] text-muted-foreground">
                            شماره رزرو: #{toPersianDigits(o.reservation_number)}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between rounded-2xl bg-glass p-3">
                      <div>
                        <div className="text-[0.7rem] text-muted-foreground">کد تحویل</div>
                        <div className="text-xl font-extrabold tracking-[0.3em] text-primary">
                          {toPersianDigits(o.delivery_code)}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold">
                          {formatPersianPrice(o.price)}{" "}
                          <span className="text-xs text-muted-foreground">تومان</span>
                        </span>
                        <button
                          type="button"
                          aria-label="کپی کد تحویل"
                          onClick={() => copyToClipboard(o)}
                          className="grid size-9 place-items-center rounded-full bg-glass-strong text-primary hover:opacity-80 transition cursor-pointer"
                        >
                          {copiedId === o.id ? (
                            <CheckCheck className="size-4 text-success" />
                          ) : (
                            <Copy className="size-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    {o.status === "pending_payment" && (
                      <div className="mt-3 flex flex-col sm:flex-row gap-2">
                        {walletBalance >= o.price && (
                          <Button
                            variant="brand"
                            className="flex-1 rounded-xl text-xs font-bold"
                            size="sm"
                            disabled={isPaymentProcessing}
                            onClick={() => handlePayPendingWithWallet(o.id)}
                          >
                            <Wallet className="size-3.5 ml-1" />
                            پرداخت با کیف پول
                          </Button>
                        )}
                        <Button
                          variant={walletBalance >= o.price ? "glass" : "brand"}
                          className="flex-1 rounded-xl text-xs font-bold"
                          size="sm"
                          disabled={isPaymentProcessing}
                          onClick={() => handlePaymentForOrder(o)}
                        >
                          پرداخت اینترنتی
                          <ChevronLeft className="size-3.5" />
                        </Button>
                        <Button
                          variant="glass"
                          className="text-destructive hover:bg-destructive-soft rounded-xl text-xs font-bold"
                          size="sm"
                          disabled={isPaymentProcessing}
                          onClick={() => setCancellingOrder(o)}
                        >
                          لغو
                        </Button>
                      </div>
                    )}

                    {o.status === "waiting" && (
                      o.can_cancel !== false ? (
                        <button
                          type="button"
                          onClick={() => setCancellingOrder(o)}
                          className="mt-3 w-full rounded-2xl py-2.5 text-xs font-bold text-destructive hover:bg-destructive-soft transition border border-destructive/20 cursor-pointer flex items-center justify-center gap-1.5"
                        >
                          <RotateCcw className="size-3.5" />
                          لغو سفارش و استرداد وجه
                        </button>
                      ) : (
                        <div className="mt-3 w-full rounded-2xl py-2 px-3 text-[11px] font-medium text-muted-foreground bg-muted/40 border border-glass-border/40 text-center flex items-center justify-center gap-1.5">
                          <Clock className="size-3 text-muted-foreground/70" />
                          <span>
                            مهلت لغو پایان یافته است{o.cancellation_deadline ? ` (آغاز توزیع از ${toPersianDigits(o.cancellation_deadline)})` : ""}
                          </span>
                        </div>
                      )
                    )}
                  </article>
                )
              })}

            {reservations.length === 0 && (
              <div className="glass rounded-[1.75rem] p-12 text-center md:col-span-2">
                <div className="mx-auto mb-4 grid size-16 place-items-center rounded-3xl bg-glass-strong text-muted-foreground">
                  <ShoppingBag className="size-8" />
                </div>
                <h3 className="text-lg font-bold">هیچ سفارشی یافت نشد</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  از منوی غذا یک غذا را انتخاب و رزرو فرمایید.
                </p>
                <Button variant="brand" className="mt-4" onClick={() => setActiveTab("menu")}>
                  مشاهده منوی غذا
                </Button>
              </div>
            )}
          </motion.section>
        )}
        </AnimatePresence>
      </main>

      {/* Food Selection Sheet / Modal - Model 2: Horizontal Fade Peek Slider */}
      <Sheet open={isDialogOpen && !isPaymentDialogOpen} onClose={() => setIsDialogOpen(false)}>
        {selectedFood && (
          <div className="flex flex-col h-full max-h-[90vh] overflow-hidden">
            {/* Top Image Banner - Compact for mobile visibility */}
            <div className="relative h-32 sm:h-40 w-full shrink-0 overflow-hidden bg-muted">
              <FoodImage
                src={selectedFood.food.image_url}
                alt={selectedFood.food.name}
                fill
                className="size-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-black/30 pointer-events-none" />
              <button
                type="button"
                aria-label="بستن"
                onClick={() => setIsDialogOpen(false)}
                className="glass absolute left-3 top-3 grid size-8 place-items-center rounded-full hover:bg-glass-strong transition cursor-pointer text-foreground shadow-md z-10"
              >
                <X className="size-4" />
              </button>
              {selectedFood.food.supports_extra_voucher && (
                <span className="absolute right-3 top-3 px-2 py-0.5 rounded-full text-[10px] font-black bg-primary/90 text-primary-foreground shadow-sm">
                  پشتیبانی از ۲ فیش
                </span>
              )}
            </div>

            {/* Scrollable Middle Body */}
            <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5 space-y-4 custom-scrollbar [touch-action:pan-y] [-webkit-overflow-scrolling:touch]">
              {/* Food Title & Base Price */}
              <div className="flex items-center justify-between">
                <h2 className="text-lg sm:text-xl font-extrabold text-foreground">{selectedFood.food.name}</h2>
                <span className="font-black text-base text-primary whitespace-nowrap">
                  {formatPersianPrice(selectedFood.food.price)} تومان
                </span>
              </div>

              {/* Time Slots - Responsive: Horizontal Scroll on Mobile, 2-Column Grid on Desktop */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="flex items-center gap-1.5 text-xs sm:text-sm font-bold text-foreground">
                    <Clock className="size-4 text-primary" />
                    <span>بازه زمانی تحویل</span>
                  </h4>
                  <span className="text-[11px] text-muted-foreground sm:hidden flex items-center gap-1">
                    <span>اسکرول افقی</span>
                    <span className="text-primary font-bold animate-pulse">←</span>
                  </span>
                </div>
                {selectedFood.time_slots && selectedFood.time_slots.length > 0 ? (
                  <div
                    className="flex sm:grid sm:grid-cols-2 gap-2 overflow-x-auto sm:overflow-visible pb-1.5 sm:pb-0 px-0.5 custom-scrollbar [touch-action:pan-x] sm:[touch-action:auto] overscroll-x-contain scroll-smooth snap-x snap-mandatory"
                    dir="rtl"
                  >
                    {[...selectedFood.time_slots]
                      .sort((a, b) => a.start_time.localeCompare(b.start_time))
                      .map((s) => {
                        const isSelected = selectedTimeSlot === s.id
                        const isFull = s.capacity !== undefined && s.capacity <= 0

                        return (
                          <button
                            key={s.id}
                            type="button"
                            disabled={isFull}
                            onClick={() => setSelectedTimeSlot(s.id)}
                            className={cn(
                              "min-w-[135px] sm:min-w-0 shrink-0 sm:shrink snap-start rounded-2xl border p-2.5 text-right transition-all flex flex-col justify-between relative cursor-pointer",
                              isFull
                                ? "opacity-40 cursor-not-allowed border-dashed border-glass-border bg-glass/20"
                                : isSelected
                                ? "border-primary bg-primary/10 shadow-sm ring-1 ring-primary/60"
                                : "border-glass-border bg-glass/70 hover:bg-glass-strong"
                            )}
                          >
                            <div className="flex items-center justify-between w-full mb-1">
                              <span className="text-xs font-bold text-foreground" dir="ltr">
                                {toPersianDigits(s.start_time.slice(0, 5))} - {toPersianDigits(s.end_time.slice(0, 5))}
                              </span>
                              {isSelected && (
                                <span className="size-4 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-[10px] shadow-xs">
                                  ✓
                                </span>
                              )}
                            </div>
                            <div className="flex items-center justify-between text-[10px] text-muted-foreground mt-1">
                              <span>ظرفیت سلف:</span>
                              <span
                                className={cn(
                                  "px-1.5 py-0.5 rounded-md font-semibold",
                                  isFull
                                    ? "bg-rose-500/10 text-rose-500"
                                    : s.capacity && s.capacity <= 15
                                    ? "bg-amber-500/10 text-amber-500"
                                    : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                                )}
                              >
                                {s.capacity !== undefined
                                  ? s.capacity > 0
                                    ? `${toPersianDigits(s.capacity)} نفر`
                                    : "تکمیل"
                                  : "نامحدود"}
                              </span>
                            </div>
                          </button>
                        )
                      })}
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-amber-500/40 bg-amber-500/10 p-2.5 text-center text-xs text-amber-700 dark:text-amber-300">
                    در حال حاضر بازه زمانی تحویل برای این غذا ثبت نشده است.
                  </div>
                )}
              </div>

              {/* Voucher Selection - Responsive: Horizontal Scroll on Mobile, 2-Column Grid on Desktop */}
              {((selectedFood.food.allowed_vouchers && selectedFood.food.allowed_vouchers.length > 0) || voucherTypes.length > 0) && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="flex items-center gap-1.5 text-xs sm:text-sm font-bold text-foreground">
                      <Ticket className="size-4 text-primary" />
                      <span>تخصیص فیش / ژتون</span>
                    </h4>
                    <span className="text-[11px] text-muted-foreground sm:hidden flex items-center gap-1">
                      <span>اسکرول افقی</span>
                      <span className="text-primary font-bold animate-pulse">←</span>
                    </span>
                  </div>

                  {userProfile?.trust_score !== undefined && userProfile.trust_score < 0 && (
                    <div className="rounded-2xl bg-destructive-soft border border-destructive/20 p-2.5 text-xs text-destructive text-center leading-relaxed">
                      به دلیل امتیاز منفی، امکان استفاده از ژتون مسدود است. جهت صفر کردن امتیاز به مدیریت مراجعه فرمایید (سفارش آزاد با پرداخت کامل همچنان امکان‌پذیر است).
                    </div>
                  )}

                  {/* Section 1: Regular Voucher */}
                  <div className="space-y-2 rounded-2xl bg-glass/40 border border-glass-border p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                        <span className="size-4.5 rounded-md bg-primary/10 text-primary flex items-center justify-center text-[10px] font-black">۱</span>
                        فیش اول (سهمیه شما):
                      </span>
                      {selectedVoucher && (
                        <span className="text-[10px] font-bold text-emerald-600 bg-emerald-500/10 px-2 py-0.5 rounded-md border border-emerald-500/20">
                          {formatPersianPrice(selectedVoucher.discount_amount)}− ت
                        </span>
                      )}
                    </div>

                    <div
                      className="flex sm:grid sm:grid-cols-2 gap-2 overflow-x-auto sm:overflow-visible pb-1.5 sm:pb-0 px-0.5 custom-scrollbar [touch-action:pan-x] sm:[touch-action:auto] overscroll-x-contain scroll-smooth snap-x snap-mandatory"
                      dir="rtl"
                    >
                      {/* Option: No Voucher (Cash) */}
                      <button
                        type="button"
                        onClick={() => setSelectedVoucherId(null)}
                        className={cn(
                          "min-w-[145px] sm:min-w-0 shrink-0 sm:shrink snap-start rounded-2xl p-2.5 sm:p-3 flex flex-col justify-between transition-all border text-right cursor-pointer relative",
                          selectedVoucherId === null
                            ? "border-primary bg-primary/10 shadow-sm ring-1 ring-primary/60"
                            : "border-glass-border bg-glass/60 hover:bg-glass-strong"
                        )}
                      >
                        <div className="flex items-center justify-between w-full mb-1">
                          <span className="font-bold text-xs text-foreground">پرداخت آزاد</span>
                          <div
                            className={cn(
                              "size-4 rounded-full border-2 flex items-center justify-center transition-colors shrink-0",
                              selectedVoucherId === null
                                ? "border-primary bg-primary"
                                : "border-muted-foreground/40 bg-transparent"
                            )}
                          >
                            {selectedVoucherId === null && <div className="size-1 rounded-full bg-white" />}
                          </div>
                        </div>
                        <div className="text-[10px] text-muted-foreground mb-2">بدون استفاده از سهمیه</div>
                        <span className="self-start rounded-full bg-glass px-2 py-0.5 text-[10px] font-medium text-muted-foreground border border-glass-border">
                          قیمت پایه
                        </span>
                      </button>

                      {/* Dynamic Vouchers */}
                      {voucherTypes.map((vt) => {
                        const isAllowed = selectedFood.food.allowed_vouchers?.some((v) => v.id === vt.id)
                        const isTrustBlocked = userProfile?.trust_score !== undefined && userProfile.trust_score < 0
                        const isDisabled = !isAllowed || isTrustBlocked
                        const isSelected = selectedVoucherId === vt.id

                        return (
                          <button
                            key={vt.id}
                            type="button"
                            disabled={isDisabled}
                            onClick={() => setSelectedVoucherId(vt.id)}
                            className={cn(
                              "min-w-[145px] sm:min-w-0 shrink-0 sm:shrink snap-start rounded-2xl p-2.5 sm:p-3 flex flex-col justify-between transition-all border text-right relative",
                              isDisabled
                                ? "opacity-45 cursor-not-allowed border-dashed border-glass-border bg-glass/30"
                                : isSelected
                                ? "border-primary bg-primary/10 shadow-sm ring-1 ring-primary/60 cursor-pointer"
                                : "border-glass-border bg-glass/60 hover:bg-glass-strong cursor-pointer"
                            )}
                          >
                            <div className="flex items-center justify-between w-full mb-1">
                              <span className="font-bold text-xs text-foreground truncate">{vt.name}</span>
                              <div
                                className={cn(
                                  "size-4 rounded-full border-2 flex items-center justify-center transition-colors shrink-0",
                                  isSelected
                                    ? "border-primary bg-primary"
                                    : "border-muted-foreground/40 bg-transparent"
                                )}
                              >
                                {isSelected && <div className="size-1 rounded-full bg-white" />}
                              </div>
                            </div>
                            <div className="text-[10px] text-muted-foreground truncate mb-2">
                              {isDisabled ? "غیرمجاز برای این غذا" : "کسر سهمیه فیش اول"}
                            </div>
                            <span className="self-start rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 px-2 py-0.5 text-[10px] font-bold">
                              {formatPersianPrice(vt.discount_amount)}− ت
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  {/* Section 2: Extra Voucher (Dual voucher / Shared meal) */}
                  {(selectedFood.food.supports_extra_voucher || (selectedFood.food.allowed_extra_vouchers && selectedFood.food.allowed_extra_vouchers.length > 0)) && (
                    <div className="space-y-2 rounded-2xl bg-blue-50/50 dark:bg-blue-950/20 border border-blue-200/80 dark:border-blue-900/60 p-3 transition-all">
                      <div className="flex items-center justify-between">
                        <div className="space-y-0.5">
                          <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                            <span className="size-4.5 rounded-md bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center text-[10px] font-black">۲</span>
                            اعمال فیش دوم (همراه / اضافه)
                          </span>
                          <p className="text-[10px] text-muted-foreground">
                            کسر سهمیه فیش دوم برای غذای دو نفره
                          </p>
                        </div>
                        <Switch
                          checked={isExtraVoucherEnabled}
                          onCheckedChange={(checked: boolean) => {
                            setIsExtraVoucherEnabled(checked)
                            if (!checked) {
                              setSelectedExtraVoucherId(null)
                            } else if (!selectedExtraVoucherId) {
                              const extraAllowed = selectedFood.food.allowed_extra_vouchers || voucherTypes
                              if (extraAllowed.length > 0) {
                                setSelectedExtraVoucherId(extraAllowed[0].id)
                              }
                            }
                          }}
                        />
                      </div>

                      {/* Extra Voucher Options (Collapsed when Switch is OFF) */}
                      {isExtraVoucherEnabled && (
                        <div className="pt-2 border-t border-blue-200/60 dark:border-blue-900/50 space-y-1.5 animate-in fade-in duration-200">
                          <div className="flex items-center justify-between text-[11px] text-blue-900 dark:text-blue-300">
                            <span className="font-semibold">انتخاب نوع فیش دوم (همراه):</span>
                            <span className="text-[10px] text-muted-foreground sm:hidden">اسکرول افقی ←</span>
                          </div>

                          <div
                            className="flex sm:grid sm:grid-cols-2 gap-2 overflow-x-auto sm:overflow-visible pb-1.5 sm:pb-0 px-0.5 custom-scrollbar [touch-action:pan-x] sm:[touch-action:auto] overscroll-x-contain scroll-smooth snap-x snap-mandatory"
                            dir="rtl"
                          >
                            {voucherTypes.map((vt) => {
                              const isAllowed = selectedFood.food.allowed_extra_vouchers
                                ? selectedFood.food.allowed_extra_vouchers.some((v) => v.id === vt.id)
                                : true
                              const isTrustBlocked = userProfile?.trust_score !== undefined && userProfile.trust_score < 0
                              const isDisabled = !isAllowed || isTrustBlocked
                              const isSelected = selectedExtraVoucherId === vt.id

                              return (
                                <button
                                  key={vt.id}
                                  type="button"
                                  disabled={isDisabled}
                                  onClick={() => setSelectedExtraVoucherId(vt.id)}
                                  className={cn(
                                    "min-w-[140px] sm:min-w-0 shrink-0 sm:shrink snap-start rounded-2xl p-2.5 sm:p-3 flex flex-col justify-between transition-all border text-right relative",
                                    isDisabled
                                      ? "opacity-45 cursor-not-allowed border-dashed border-glass-border bg-glass/30"
                                      : isSelected
                                      ? "border-blue-600 bg-blue-50/80 dark:bg-blue-950/60 shadow-xs ring-1 ring-blue-500 cursor-pointer"
                                      : "border-glass-border bg-white dark:bg-slate-900/60 hover:bg-glass-strong cursor-pointer"
                                  )}
                                >
                                  <div className="flex items-center justify-between w-full mb-1">
                                    <span className="font-bold text-xs text-foreground truncate">{vt.name}</span>
                                    <div
                                      className={cn(
                                        "size-3.5 rounded-full border-2 flex items-center justify-center transition-colors shrink-0",
                                        isSelected
                                          ? "border-blue-600 bg-blue-600"
                                          : "border-muted-foreground/40 bg-transparent"
                                      )}
                                    >
                                      {isSelected && <div className="size-1 rounded-full bg-white" />}
                                    </div>
                                  </div>
                                  <div className="text-[10px] text-muted-foreground truncate mb-1.5">
                                    {isDisabled ? "غیرمجاز" : "فیش اضافه"}
                                  </div>
                                  <span className="self-start rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 px-2 py-0.5 text-[10px] font-bold">
                                    {formatPersianPrice(vt.discount_amount)}− ت
                                  </span>
                                </button>
                              )
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Live Transparent Price Breakdown Box */}
                  <div className="rounded-2xl bg-glass/60 p-3 border border-glass-border text-xs space-y-2">
                    <div className="flex justify-between text-muted-foreground">
                      <span>قیمت پایه غذا:</span>
                      <span>{formatPersianPrice(selectedFood.food.price)} تومان</span>
                    </div>
                    {selectedVoucher && (
                      <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-medium">
                        <span>کسر فیش اول ({selectedVoucher.name}):</span>
                        <span>{formatPersianPrice(voucherDiscount)}− تومان</span>
                      </div>
                    )}
                    {isExtraVoucherEnabled && selectedExtraVoucher && (
                      <div className="flex justify-between text-blue-600 dark:text-blue-400 font-medium">
                        <span>کسر فیش دوم ({selectedExtraVoucher.name}):</span>
                        <span>{formatPersianPrice(extraVoucherDiscount)}− تومان</span>
                      </div>
                    )}

                    {/* Surplus Points Reward Banner */}
                    {surplusAmount > 0 && (
                      <div className="rounded-xl bg-gradient-to-r from-emerald-500/15 via-teal-500/15 to-emerald-500/15 border border-emerald-500/40 p-2.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-1.5 text-emerald-700 dark:text-emerald-300 shadow-sm animate-in fade-in duration-200">
                        <div className="flex items-center gap-1.5 font-bold text-xs">
                          <span className="text-sm">🎉</span>
                          <span>مازاد فیش ({formatPersianPrice(surplusAmount)} تومان):</span>
                        </div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="px-2.5 py-0.5 rounded-full bg-emerald-600 text-white font-black text-xs shadow-xs">
                            {Math.floor(surplusAmount / 100000) > 0
                              ? `+${toPersianDigits(Math.floor(surplusAmount / 100000))} امتیاز باشگاه`
                              : `ثبت در سابقه وفاداری`}
                          </span>
                          <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">
                            (پس از تحویل سفارش • هر ۱۰۰ هزار تومن = ۱+ امتیاز)
                          </span>
                        </div>
                      </div>
                    )}

                    <div className="border-t border-glass-border pt-1.5 flex justify-between font-extrabold text-foreground text-sm">
                      <span>مبلغ نهایی پرداختی:</span>
                      <span className={cn(calculateTotalPrice() === 0 ? "text-emerald-600 dark:text-emerald-400 font-black" : "text-primary font-black")}>
                        {calculateTotalPrice() === 0 ? "۰ تومان (رایگان با فیش)" : `${formatPersianPrice(calculateTotalPrice())} تومان`}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Bottom Footer Separator - Floating/Sticky at bottom with inset separator */}
            <div className="shrink-0 px-5 pb-5 pt-2" dir="rtl">
              <div className="flex items-center justify-between pt-2 border-t border-glass-border">
                {/* Right Corner: Button */}
                <Button
                  variant="brand"
                  disabled={!selectedTimeSlot}
                  onClick={handleConfirmSelection}
                  className="gap-1 h-11 rounded-xl px-5 text-sm font-bold shadow-md cursor-pointer"
                >
                  <ChevronRight className="size-4" />
                  <span>{calculateTotalPrice() === 0 ? "تأیید سفارش رایگان" : "ادامه به پرداخت"}</span>
                </Button>

                {/* Left Corner: Amount */}
                <div className="text-left">
                  <div className="text-xs text-muted-foreground">مبلغ نهایی</div>
                  <div className={cn("text-xl font-extrabold", calculateTotalPrice() === 0 ? "text-emerald-600 dark:text-emerald-400" : "text-foreground")}>
                    {calculateTotalPrice() === 0 ? (
                      <span className="text-base font-black">رایگان</span>
                    ) : (
                      <>
                        {formatPersianPrice(calculateTotalPrice())}{" "}
                        <span className="text-xs font-normal text-muted-foreground">تومان</span>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </Sheet>

      {/* Payment Confirmation Sheet / Modal */}
      <Sheet open={isPaymentDialogOpen} onClose={() => setIsPaymentDialogOpen(false)}>
        <div className="space-y-5 p-6 text-center overflow-y-auto overscroll-contain custom-scrollbar [touch-action:pan-y] [-webkit-overflow-scrolling:touch]">
          <div className="mx-auto grid size-16 place-items-center rounded-3xl bg-brand text-primary-foreground shadow-glow">
            <CreditCard className="size-7" />
          </div>
          <div>
            <h2 className="text-xl font-extrabold text-foreground">تأیید و پرداخت</h2>
            <p className="mt-1 text-sm text-muted-foreground">{selectedFood?.food.name}</p>
          </div>

          <div className="rounded-2xl bg-glass p-4 text-sm space-y-2.5 border border-glass-border text-foreground">
            <div className="flex justify-between items-center text-muted-foreground">
              <span>قیمت پایه غذا:</span>
              <span>{formatPersianPrice(selectedFood?.food.price ?? 0)} تومان</span>
            </div>
            <div className="flex justify-between items-center text-muted-foreground">
              <span>فیش اول:</span>
              <span className="font-medium text-foreground">
                {selectedVoucher ? selectedVoucher.name : "بدون ژتون (پرداخت نقدی)"}
              </span>
            </div>
            {voucherDiscount > 0 && (
              <div className="flex justify-between items-center text-emerald-600 dark:text-emerald-400 font-medium">
                <span>تخفیف فیش اول:</span>
                <span>−{formatPersianPrice(voucherDiscount)} تومان</span>
              </div>
            )}
            {isExtraVoucherEnabled && selectedExtraVoucher && (
              <>
                <div className="flex justify-between items-center text-muted-foreground">
                  <span>فیش دوم (همراه):</span>
                  <span className="font-medium text-foreground">{selectedExtraVoucher.name}</span>
                </div>
                {extraVoucherDiscount > 0 && (
                  <div className="flex justify-between items-center text-blue-600 dark:text-blue-400 font-medium">
                    <span>تخفیف فیش دوم:</span>
                    <span>−{formatPersianPrice(extraVoucherDiscount)} تومان</span>
                  </div>
                )}
              </>
            )}
            <div className="border-t border-glass-border pt-3 flex justify-between items-center font-bold text-base">
              <span>مبلغ قابل پرداخت:</span>
              <span className="text-primary font-black">{formatPersianPrice(calculateTotalPrice())} تومان</span>
            </div>
          </div>

          {/* Wallet Balance Banner */}
          <div className="rounded-2xl bg-orange-500/10 border border-orange-500/20 p-3.5 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <div className="size-8 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white flex items-center justify-center shrink-0 shadow-2xs">
                <Wallet className="size-4" />
              </div>
              <div className="text-right">
                <span className="font-bold text-foreground block">موجودی کیف پول</span>
                <span className="text-[10px] text-muted-foreground font-mono">
                  {formatPersianPrice(walletBalance)} تومان
                </span>
              </div>
            </div>
            <Button
              type="button"
              variant="glass"
              size="sm"
              onClick={() => setIsWalletModalOpen(true)}
              className="h-8 px-2.5 text-[11px] font-bold text-orange-600 hover:text-orange-700 rounded-xl"
            >
              <Plus className="size-3 ml-1" />
              افزایش موجودی
            </Button>
          </div>

          <div className="space-y-2 pt-2 border-t border-glass-border">
            {calculateTotalPrice() === 0 ? (
              <Button
                variant="brand"
                className="w-full h-11 rounded-xl text-sm font-bold shadow-md cursor-pointer"
                disabled={isPaymentProcessing}
                onClick={handlePayment}
              >
                {isPaymentProcessing ? "در حال پردازش..." : "ثبت نهایی سفارش رایگان"}
              </Button>
            ) : walletBalance >= calculateTotalPrice() ? (
              <>
                <Button
                  variant="brand"
                  className="w-full h-11 rounded-xl text-sm font-bold shadow-md shadow-orange-500/20 cursor-pointer flex items-center justify-center gap-2"
                  disabled={isPaymentProcessing}
                  onClick={handlePaymentWithWallet}
                >
                  {isPaymentProcessing ? (
                    "در حال پرداخت از کیف پول..."
                  ) : (
                    <>
                      <Wallet className="size-4" />
                      <span>پرداخت با کیف پول (آنی)</span>
                    </>
                  )}
                </Button>
                <Button
                  variant="glass"
                  className="w-full h-10 rounded-xl text-xs font-semibold cursor-pointer text-muted-foreground hover:text-foreground"
                  disabled={isPaymentProcessing}
                  onClick={handlePayment}
                >
                  <CreditCard className="size-3.5 ml-1.5" />
                  پرداخت از طریق درگاه بانکی شاپرک
                </Button>
              </>
            ) : (
              <>
                <Button
                  variant="brand"
                  className="w-full h-11 rounded-xl text-sm font-bold shadow-md cursor-pointer flex items-center justify-center gap-2"
                  disabled={isPaymentProcessing}
                  onClick={handlePayment}
                >
                  {isPaymentProcessing ? (
                    "در حال اتصال به درگاه..."
                  ) : (
                    <>
                      <CreditCard className="size-4" />
                      <span>پرداخت از طریق درگاه بانکی</span>
                    </>
                  )}
                </Button>
                <Button
                  variant="glass"
                  className="w-full h-10 rounded-xl text-xs font-semibold cursor-pointer text-orange-600 hover:bg-orange-500/10"
                  onClick={() => setIsWalletModalOpen(true)}
                >
                  <Plus className="size-3.5 ml-1" />
                  شارژ کیف پول و پرداخت سریع
                </Button>
              </>
            )}

            <Button
              variant="ghost"
              className="w-full h-9 rounded-xl text-xs text-muted-foreground cursor-pointer"
              onClick={() => {
                setIsPaymentDialogOpen(false)
                setIsDialogOpen(true)
              }}
            >
              بازگشت به انتخاب غذا
            </Button>
          </div>
        </div>
      </Sheet>

      {/* Wallet Management Modal */}
      <WalletModal
        isOpen={isWalletModalOpen}
        onClose={() => setIsWalletModalOpen(false)}
        balance={walletBalance}
        onBalanceUpdate={(newBal) => setWalletBalance(newBal)}
      />

      {/* Cancel Order Confirmation Modal */}
      <CancelOrderModal
        isOpen={Boolean(cancellingOrder)}
        onClose={() => setCancellingOrder(null)}
        order={cancellingOrder}
        onConfirm={handleConfirmCancelReservation}
        isCancelling={isCancellingOrder}
      />
    </div>
  )
}
