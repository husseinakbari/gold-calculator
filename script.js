const form = document.getElementById('goldForm');
const resultValue = document.getElementById('resultValue');
const resultLabel = document.getElementById('resultLabel');
const error = document.getElementById('error');
const dollarInput = document.getElementById('dollar');
const ounceInput = document.getElementById('ounce');
const refreshOunceButton = document.getElementById('refreshOunce');
const ounceStatus = document.getElementById('ounceStatus');
const GOLD_API_URL = 'https://api.gold-api.com/price/XAU';

const formatNumber = (number) => new Intl.NumberFormat('fa-IR', {
  maximumFractionDigits: 0
}).format(number);

const parseSeparatedNumber = (value) => Number(
  value.replace(/[\s,،٬]/g, '')
);

dollarInput.addEventListener('input', () => {
  const digits = dollarInput.value.replace(/\D/g, '');
  dollarInput.value = digits ? Number(digits).toLocaleString('en-US') : '';
});

const fetchLiveOuncePrice = async () => {
  refreshOunceButton.disabled = true;
  refreshOunceButton.textContent = 'در حال دریافت…';
  ounceStatus.classList.remove('error-status');
  ounceStatus.textContent = '';

  try {
    const response = await fetch(GOLD_API_URL, { cache: 'no-store' });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data = await response.json();
    const price = Number(data.price);

    if (!Number.isFinite(price) || price <= 0) {
      throw new Error('Invalid price');
    }

    ounceInput.value = price.toFixed(2);
    const updatedAt = data.updatedAt ? new Date(data.updatedAt) : new Date();
    const time = new Intl.DateTimeFormat('fa-IR', {
      hour: '2-digit',
      minute: '2-digit'
    }).format(updatedAt);
    ounceStatus.textContent = `بروزرسانی: ${time}`;
  } catch (fetchError) {
    console.error('Unable to fetch the live gold price:', fetchError);
    ounceStatus.classList.add('error-status');
    ounceStatus.textContent = 'دریافت نشد؛ نرخ را دستی وارد کنید.';
  } finally {
    refreshOunceButton.disabled = false;
    refreshOunceButton.textContent = 'بروزرسانی قیمت';
  }
};

refreshOunceButton.addEventListener('click', fetchLiveOuncePrice);
fetchLiveOuncePrice();

form.addEventListener('submit', (event) => {
  event.preventDefault();

  const ounce = Number(ounceInput.value);
  const dollar = parseSeparatedNumber(dollarInput.value);
  const weight = Number(document.getElementById('weight').value);
  const currency = document.getElementById('currency').value;

  if (![ounce, dollar, weight].every(Number.isFinite) || ounce <= 0 || dollar <= 0 || weight <= 0) {
    error.textContent = 'لطفاً همه مقادیر را به‌درستی و بزرگ‌تر از صفر وارد کنید.';
    resultValue.textContent = '—';
    return;
  }

  error.textContent = '';
  const pricePerGram = (ounce * dollar / 31.1034768) * 0.75;
  const totalPrice = pricePerGram * weight;

  resultLabel.textContent = `قیمت تقریبی ${formatNumber(weight)} گرم طلای ۱۸ عیار`;
  resultValue.textContent = `${formatNumber(totalPrice)} ${currency}`;
});
