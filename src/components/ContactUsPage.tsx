import {CheckCircle2, Mail, MapPin, Phone, Send} from 'lucide-react';
import {useState, type FormEvent} from 'react';

interface ContactUsPageProps {
  websiteName?: string;
  supportEmail: string;
  supportPhone?: string;
}

export function ContactUsPage({
  websiteName = 'Advitya Sanatani Store',
  supportEmail,
  supportPhone,
}: ContactUsPageProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('Product Consultation / Rudraksha Guidance');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sentMessage, setSentMessage] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    setSentMessage('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({name, email, phone, subject, message}),
      });
      const data = (await res.json()) as {message?: string; error?: string};
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not send your message.');
        return;
      }
      setSentMessage(data.message || 'Your message has been emailed to our support desk.');
      setName('');
      setEmail('');
      setPhone('');
      setMessage('');
    } catch {
      setErrorMsg('Network error sending message.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="w-full px-2 sm:px-2.5 md:px-[var(--store-page-px,15px)] min-[1501px]:max-w-[1920px] min-[1501px]:mx-auto py-12">
      <div className="mb-10">
        <p
          style={{color: 'var(--theme-accent, #9A6F26)'}}
          className="text-xs font-semibold tracking-[0.12em] uppercase mb-1.5"
        >
          {websiteName} Support Desk
        </p>
        <h1 className="font-display text-4xl font-semibold mb-2">Contact Us</h1>
        <p style={{color: 'var(--theme-muted-color, #6B5E52)'}} className="text-sm max-w-2xl">
          Have questions about Rudraksha selection, custom Chola brass idol dimensions, bulk temple
          orders, or Shiprocket tracking? Send an email directly below.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 space-y-4">
          <div
            style={{
              backgroundColor: 'var(--theme-surface-bg, #FFFFFF)',
              borderColor: 'var(--theme-border-color, #E4D9C8)',
            }}
            className="border rounded-xl p-6 space-y-5"
          >
            <div className="flex items-start gap-3">
              <Mail style={{color: 'var(--theme-accent, #9A6F26)'}} className="w-5 h-5 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold">Direct Support Email</p>
                <p style={{color: 'var(--theme-muted-color, #6B5E52)'}} className="text-sm mt-0.5">{supportEmail}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone style={{color: 'var(--theme-accent, #9A6F26)'}} className="w-5 h-5 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold">Customer Care</p>
                <p style={{color: 'var(--theme-muted-color, #6B5E52)'}} className="text-sm mt-0.5">
                  {supportPhone ? `${supportPhone} · ` : ''}Monday – Saturday · 10:00 AM to 7:00 PM IST
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <MapPin style={{color: 'var(--theme-accent, #9A6F26)'}} className="w-5 h-5 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold">Dispatch &amp; Sanctum Studio</p>
                <p style={{color: 'var(--theme-muted-color, #6B5E52)'}} className="text-sm mt-0.5">
                  Dashashwamedh Heritage Enclave, Varanasi — 221001, Uttar Pradesh, India
                </p>
              </div>
            </div>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          style={{
            backgroundColor: 'var(--theme-surface-bg, #FFFFFF)',
            borderColor: 'var(--theme-border-color, #E4D9C8)',
          }}
          className="lg:col-span-7 border rounded-xl p-6 sm:p-8 space-y-4"
        >
          <h2
            style={{borderColor: 'var(--theme-border-color, #F3ECE1)'}}
            className="font-display text-2xl font-semibold pb-3 border-b"
          >
            Send an Email Inquiry
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#4A3F35] mb-1">Full Name *</label>
              <input
                required
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                className="w-full px-3 py-2 text-sm border border-[#E4D9C8] rounded-md bg-[#FAF7F2]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#4A3F35] mb-1">Email ID *</label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3 py-2 text-sm border border-[#E4D9C8] rounded-md bg-[#FAF7F2]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                Phone / WhatsApp
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="w-full px-3 py-2 text-sm border border-[#E4D9C8] rounded-md bg-[#FAF7F2]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#4A3F35] mb-1">Subject</label>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#E4D9C8] rounded-md bg-[#FAF7F2]"
              >
                <option value="Product Consultation / Rudraksha Guidance">
                  Product Consultation / Rudraksha Guidance
                </option>
                <option value="Order & Shiprocket Tracking Support">
                  Order &amp; Shiprocket Tracking Support
                </option>
                <option value="Custom Brass Idol / Temple Order">
                  Custom Brass Idol / Temple Order
                </option>
                <option value="Payment / Refund Inquiry">Payment / Refund Inquiry</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#4A3F35] mb-1">Message *</label>
            <textarea
              required
              rows={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write your question or order number here..."
              className="w-full px-3 py-2 text-sm border border-[#E4D9C8] rounded-md bg-[#FAF7F2]"
            />
          </div>

          {sentMessage && (
            <div className="p-3 bg-[#2E6F40]/10 border border-[#2E6F40]/30 rounded text-xs text-[#1F4E2C] font-medium flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{sentMessage}</span>
            </div>
          )}
          {errorMsg && (
            <div className="p-3 bg-[#7A241D]/10 border border-[#7A241D]/30 rounded text-xs text-[#7A241D] font-medium">
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="store-btn-primary inline-flex items-center justify-center gap-2 px-6 py-3 text-sm cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span>{submitting ? 'Sending Email...' : 'Send Message'}</span>
          </button>
        </form>
      </div>
    </main>
  );
}
