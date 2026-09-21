import { useState } from 'react'
import './App.css'

const COUNTRIES = ['United States', 'Canada', 'United Kingdom', 'Australia']
const STATES = ['Please Select', 'California', 'New York', 'Texas', 'Florida', 'Other']
const CARD_BRANDS = [
  { id: 'visa', label: 'Visa', icon: 'fa-cc-visa' },
  { id: 'mastercard', label: 'Mastercard', icon: 'fa-cc-mastercard' },
  { id: 'amex', label: 'Amex', icon: 'fa-cc-amex' },
  { id: 'discover', label: 'Discover', icon: 'fa-cc-discover' },
]
const MONTHS = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0'))
const YEARS = Array.from({ length: 12 }, (_, i) => String(new Date().getFullYear() + i))

const REQUIRED_FIELDS = [
  'firstName',
  'lastName',
  'address',
  'city',
  'country',
  'state',
  'zip',
  'email',
  'cardBrand',
  'cardNumber',
  'cardName',
  'expMonth',
  'expYear',
  'cvv',
]

const initialForm = {
  amount: '',
  firstName: '',
  lastName: '',
  address: '',
  city: '',
  country: 'United States',
  state: 'Please Select',
  zip: '',
  email: '',
  cardBrand: '',
  cardNumber: '',
  cardName: '',
  expMonth: MONTHS[0],
  expYear: YEARS[0],
  cvv: '',
}

function isEmpty(value) {
  return value == null || String(value).trim() === '' || value === 'Please Select'
}

export default function App() {
  const [form, setForm] = useState(initialForm)
  const [invalidFields, setInvalidFields] = useState(new Set())
  const [showValidationModal, setShowValidationModal] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  function setField(name, value) {
    setForm((f) => ({ ...f, [name]: value }))
    if (invalidFields.has(name)) {
      setInvalidFields((prev) => {
        const next = new Set(prev)
        next.delete(name)
        return next
      })
    }
  }

  function handleSubmit(e) {
    e.preventDefault()
    const missing = REQUIRED_FIELDS.filter((name) => isEmpty(form[name]))
    if (missing.length > 0) {
      setInvalidFields(new Set(missing))
      setShowValidationModal(true)
      return
    }
    setInvalidFields(new Set())
    setSubmitted(true)
  }

  function fieldClass(name) {
    return `pay-input${invalidFields.has(name) ? ' pay-input-invalid' : ''}`
  }

  if (submitted) {
    return (
      <div className="pay-card">
        <div className="pay-success">
          <i className="fas fa-check-circle" />
          <h3>Preview submitted</h3>
          <p>
            This is a front-end preview only - no payment processor is connected yet, so nothing was actually
            charged.
          </p>
          <button type="button" className="pay-submit-btn" onClick={() => { setForm(initialForm); setSubmitted(false) }}>
            Start Over
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="pay-card">
      <div className="pay-example-banner">
        This is an example page that we can setup for business to take payments securely and easily online.
      </div>

      <form onSubmit={handleSubmit} noValidate>
        <div className="pay-section">
          <div className="pay-section-header">Payment Information</div>
          <div className="pay-section-body">
            <div className="pay-field pay-field-amount">
              <label htmlFor="pay-amount">Amount:</label>
              <div className="pay-amount-row">
                <input
                  id="pay-amount"
                  type="number"
                  min="0"
                  step="0.01"
                  className="pay-input"
                  value={form.amount}
                  onChange={(e) => setField('amount', e.target.value)}
                />
                <span className="pay-currency">USD</span>
              </div>
            </div>
          </div>
        </div>

        <div className="pay-section">
          <div className="pay-section-header">Billing Information</div>
          <div className="pay-section-body">
            <div className="pay-field">
              <label htmlFor="pay-firstName">First Name:</label>
              <input id="pay-firstName" type="text" className={fieldClass('firstName')} value={form.firstName} onChange={(e) => setField('firstName', e.target.value)} />
            </div>
            <div className="pay-field">
              <label htmlFor="pay-lastName">Last Name:</label>
              <input id="pay-lastName" type="text" className={fieldClass('lastName')} value={form.lastName} onChange={(e) => setField('lastName', e.target.value)} />
            </div>
            <div className="pay-field">
              <label htmlFor="pay-address">Address:</label>
              <input id="pay-address" type="text" className={fieldClass('address')} value={form.address} onChange={(e) => setField('address', e.target.value)} />
            </div>
            <div className="pay-field">
              <label htmlFor="pay-city">City:</label>
              <input id="pay-city" type="text" className={fieldClass('city')} value={form.city} onChange={(e) => setField('city', e.target.value)} />
            </div>
            <div className="pay-field">
              <label htmlFor="pay-country">Country:</label>
              <select id="pay-country" className={fieldClass('country')} value={form.country} onChange={(e) => setField('country', e.target.value)}>
                {COUNTRIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="pay-field">
              <label htmlFor="pay-state">State/Province:</label>
              <select id="pay-state" className={fieldClass('state')} value={form.state} onChange={(e) => setField('state', e.target.value)}>
                {STATES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div className="pay-field">
              <label htmlFor="pay-zip">ZIP/Postal Code:</label>
              <input id="pay-zip" type="text" className={fieldClass('zip')} value={form.zip} onChange={(e) => setField('zip', e.target.value)} />
            </div>
            <div className="pay-field">
              <label htmlFor="pay-email">E-mail:</label>
              <input id="pay-email" type="email" className={fieldClass('email')} value={form.email} onChange={(e) => setField('email', e.target.value)} />
            </div>
          </div>
        </div>

        <div className="pay-section">
          <div className="pay-section-header">Credit Card Information</div>
          <div className="pay-section-body">
            <div className="pay-field">
              <label>I have:</label>
              <div className="pay-card-brands">
                {CARD_BRANDS.map((brand) => (
                  <label key={brand.id} className={`pay-card-brand${form.cardBrand === brand.id ? ' pay-card-brand-selected' : ''}`}>
                    <input
                      type="radio"
                      name="cardBrand"
                      value={brand.id}
                      checked={form.cardBrand === brand.id}
                      onChange={(e) => setField('cardBrand', e.target.value)}
                    />
                    <i className={`fab ${brand.icon}`} title={brand.label} />
                  </label>
                ))}
              </div>
              {invalidFields.has('cardBrand') && <div className="pay-brand-hint">Select a card type</div>}
            </div>
            <div className="pay-field">
              <label htmlFor="pay-cardNumber">Card Number:</label>
              <input id="pay-cardNumber" type="text" inputMode="numeric" className={fieldClass('cardNumber')} value={form.cardNumber} onChange={(e) => setField('cardNumber', e.target.value)} />
            </div>
            <div className="pay-field">
              <label htmlFor="pay-cardName">Name on Card:</label>
              <input id="pay-cardName" type="text" className={fieldClass('cardName')} value={form.cardName} onChange={(e) => setField('cardName', e.target.value)} />
            </div>
            <div className="pay-field">
              <label>Expiration Date:</label>
              <div className="pay-exp-row">
                <select className={fieldClass('expMonth')} value={form.expMonth} onChange={(e) => setField('expMonth', e.target.value)}>
                  {MONTHS.map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
                <select className={fieldClass('expYear')} value={form.expYear} onChange={(e) => setField('expYear', e.target.value)}>
                  {YEARS.map((y) => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="pay-field pay-field-cvv">
              <label htmlFor="pay-cvv">CVV:</label>
              <div className="pay-cvv-row">
                <input id="pay-cvv" type="text" inputMode="numeric" maxLength={4} className={fieldClass('cvv')} value={form.cvv} onChange={(e) => setField('cvv', e.target.value)} />
                <i className="fas fa-question-circle pay-cvv-hint" title="3 or 4 digit security code on the back of your card" />
              </div>
            </div>
          </div>
        </div>

        {invalidFields.size > 0 && (
          <div className="pay-required-note">All highlighted fields need be completed first.</div>
        )}

        <button type="submit" className="pay-submit-btn">SUBMIT</button>
      </form>

      {showValidationModal && (
        <div className="pay-modal-backdrop" onClick={() => setShowValidationModal(false)}>
          <div className="pay-modal" onClick={(e) => e.stopPropagation()}>
            <p>All highlighted fields need be completed first.</p>
            <button type="button" className="pay-modal-ok" onClick={() => setShowValidationModal(false)}>OK</button>
          </div>
        </div>
      )}
    </div>
  )
}
