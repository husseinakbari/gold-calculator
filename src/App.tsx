import { FormEvent, useCallback, useEffect, useState } from 'react'

type MetalKey = 'gold' | 'silver'

interface MetalConfig {
  symbol: 'XAU' | 'XAG'
  name: string
  description: string
  title: string
  subtitle: string
  purity: number
  purityText: string
  ouncePlaceholder: string
  note: string
}

const METALS: Record<MetalKey, MetalConfig> = {
  gold: {
    symbol: 'XAU',
    name: 'طلا',
    description: 'طلای ۱۸ عیار',
    title: 'محاسبه‌گر طلای ۱۸ عیار',
    subtitle: 'قیمت تقریبی طلا را با نرخ انس جهانی و دلار محاسبه کنید.',
    purity: 0.75,
    purityText: '۰٫۷۵',
    ouncePlaceholder: 'مثلاً ۳۳۰۰',
    note: 'این مبلغ ارزش تقریبی طلای خام است و اجرت ساخت، سود فروشنده، مالیات و حباب بازار را شامل نمی‌شود.',
  },
  silver: {
    symbol: 'XAG',
    name: 'نقره',
    description: 'نقره ۹۹۹',
    title: 'محاسبه‌گر نقره ۹۹۹',
    subtitle: 'قیمت تقریبی نقره خالص را با نرخ انس جهانی و دلار محاسبه کنید.',
    purity: 0.999,
    purityText: '۰٫۹۹۹',
    ouncePlaceholder: 'مثلاً ۳۳',
    note: 'این مبلغ ارزش تقریبی نقره خام ۹۹۹ است و اجرت ساخت، سود فروشنده، مالیات و حباب بازار را شامل نمی‌شود.',
  },
}

const TROY_OUNCE_IN_GRAMS = 31.1034768

const formatNumber = (value: number) =>
  new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 0 }).format(value)

const parseSeparatedNumber = (value: string) =>
  Number(value.replace(/[\s,،٬]/g, ''))

function App() {
  const [metalKey, setMetalKey] = useState<MetalKey>('gold')
  const [ounce, setOunce] = useState('')
  const [dollar, setDollar] = useState('')
  const [result, setResult] = useState<number | null>(null)
  const [error, setError] = useState('')
  const [status, setStatus] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const metal = METALS[metalKey]

  const fetchLivePrice = useCallback(async (signal?: AbortSignal) => {
    setIsLoading(true)
    setStatus('')

    try {
      const response = await fetch(`https://api.gold-api.com/price/${metal.symbol}`, {
        cache: 'no-store',
        signal,
      })
      if (!response.ok) throw new Error(`HTTP ${response.status}`)

      const data: { price?: unknown; updatedAt?: string } = await response.json()
      const price = Number(data.price)
      if (!Number.isFinite(price) || price <= 0) throw new Error('Invalid price')

      setOunce(price.toFixed(2))
      const updatedAt = data.updatedAt ? new Date(data.updatedAt) : new Date()
      const time = new Intl.DateTimeFormat('fa-IR', {
        hour: '2-digit',
        minute: '2-digit',
      }).format(updatedAt)
      setStatus(`بروزرسانی: ${time}`)
    } catch (fetchError) {
      if (fetchError instanceof DOMException && fetchError.name === 'AbortError') return
      console.error(`Unable to fetch the live ${metalKey} price:`, fetchError)
      setStatus('دریافت نشد؛ نرخ را دستی وارد کنید.')
    } finally {
      if (!signal?.aborted) setIsLoading(false)
    }
  }, [metal.symbol, metalKey])

  useEffect(() => {
    const controller = new AbortController()

    const loadPrice = async () => {
      try {
        const response = await fetch(`https://api.gold-api.com/price/${metal.symbol}`, {
          cache: 'no-store',
          signal: controller.signal,
        })
        if (!response.ok) throw new Error(`HTTP ${response.status}`)

        const data: { price?: unknown; updatedAt?: string } = await response.json()
        const price = Number(data.price)
        if (!Number.isFinite(price) || price <= 0) throw new Error('Invalid price')

        setOunce(price.toFixed(2))
        const updatedAt = data.updatedAt ? new Date(data.updatedAt) : new Date()
        const time = new Intl.DateTimeFormat('fa-IR', {
          hour: '2-digit',
          minute: '2-digit',
        }).format(updatedAt)
        setStatus(`بروزرسانی: ${time}`)
      } catch (fetchError) {
        if (fetchError instanceof DOMException && fetchError.name === 'AbortError') return
        console.error(`Unable to fetch the live ${metalKey} price:`, fetchError)
        setStatus('دریافت نشد؛ نرخ را دستی وارد کنید.')
      } finally {
        if (!controller.signal.aborted) setIsLoading(false)
      }
    }

    void loadPrice()
    return () => controller.abort()
  }, [metal.symbol, metalKey])

  const handleMetalChange = (key: MetalKey) => {
    if (key === metalKey) return
    setOunce('')
    setResult(null)
    setError('')
    setStatus('')
    setIsLoading(true)
    setMetalKey(key)
  }

  const handleDollarChange = (value: string) => {
    const digits = value.replace(/\D/g, '')
    setDollar(digits ? Number(digits).toLocaleString('en-US') : '')
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const ounceValue = Number(ounce)
    const dollarValue = parseSeparatedNumber(dollar)

    if (![ounceValue, dollarValue].every(Number.isFinite)
      || ounceValue <= 0 || dollarValue <= 0) {
      setError('لطفاً همه مقادیر را به‌درستی و بزرگ‌تر از صفر وارد کنید.')
      setResult(null)
      return
    }

    setError('')
    const pricePerGram = (ounceValue * dollarValue / TROY_OUNCE_IN_GRAMS) * metal.purity
    setResult(pricePerGram)
  }

  return (
    <main className="calculator" data-metal={metalKey}>
      <div className="metal-switch" role="group" aria-label="انتخاب فلز">
        {(Object.keys(METALS) as MetalKey[]).map((key) => (
          <button
            key={key}
            type="button"
            className={`metal-option ${metalKey === key ? 'active' : ''}`}
            aria-pressed={metalKey === key}
            onClick={() => handleMetalChange(key)}
          >
            {METALS[key].name}
          </button>
        ))}
      </div>

      <h1>{metal.title}</h1>
      <p className="subtitle">{metal.subtitle}</p>

      <form onSubmit={handleSubmit}>
        <div className="grid">
          <div>
            <label htmlFor="ounce">قیمت انس جهانی {metal.name} (دلار)</label>
            <input
              id="ounce"
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              placeholder={metal.ouncePlaceholder}
              value={ounce}
              onChange={(event) => setOunce(event.target.value)}
              required
            />
            <div className="live-price">
              <button
                className="refresh-button"
                type="button"
                disabled={isLoading}
                onClick={() => void fetchLivePrice()}
              >
                {isLoading ? 'در حال دریافت…' : 'بروزرسانی قیمت'}
              </button>
              <span className={`price-status ${status.startsWith('دریافت نشد') ? 'error-status' : ''}`} role="status">
                {status}
              </span>
            </div>
          </div>

          <div>
            <label htmlFor="dollar">نرخ هر دلار</label>
            <input
              id="dollar"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              placeholder="مثلاً 100,000"
              value={dollar}
              onChange={(event) => handleDollarChange(event.target.value)}
              required
            />
          </div>

        </div>

        <button className="calculate-button" type="submit">محاسبه قیمت {metal.name}</button>
        <p className="error" role="alert">{error}</p>
      </form>

      <section className="result" aria-live="polite">
        <span>قیمت تقریبی یک گرم {metal.description}</span>
        <strong>{result === null ? '—' : `${formatNumber(result)} تومان`}</strong>
      </section>

      <p className="formula">
        فرمول هر گرم: (انس جهانی × نرخ دلار ÷ ۳۱٫۱۰۳۵) × {metal.purityText}
      </p>
      <p className="note">{metal.note}</p>
    </main>
  )
}

export default App
