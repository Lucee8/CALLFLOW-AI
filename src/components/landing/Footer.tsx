export function Footer() {
  return (
    <footer className="bg-[#090C10] py-12">
      <div className="mx-auto max-w-[1200px] px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 border-b border-white/10 pb-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <a
              href="#"
              className="font-display text-lg font-bold tracking-tight text-[#F3F6FA]"
            >
              CALLFLOW
            </a>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-[#94A3B8]">
              Cloud-based post-call WhatsApp automation for Indian businesses. Built for multi-tenant
              reliability across clinics, dealerships, and service desks.
            </p>
            <p className="mt-4 text-xs text-[#64748B]">
              Bengaluru · Mumbai · Gurugram
            </p>
          </div>

          <div className="md:col-span-3">
            <p className="text-xs font-semibold text-[#E2E8F0]">Product</p>
            <ul className="mt-3 space-y-2.5 text-sm text-[#94A3B8]">
              <li>
                <a href="#benefits" className="hover:text-[#F3F6FA] transition-colors">
                  Benefits
                </a>
              </li>
              <li>
                <a href="#how-it-works" className="hover:text-[#F3F6FA] transition-colors">
                  How It Works
                </a>
              </li>
              <li>
                <a href="#features" className="hover:text-[#F3F6FA] transition-colors">
                  Features
                </a>
              </li>
              <li>
                <a href="#pricing" className="hover:text-[#F3F6FA] transition-colors">
                  Pricing
                </a>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4">
            <p className="text-xs font-semibold text-[#E2E8F0]">Architecture &amp; Compliance</p>
            <ul className="mt-3 space-y-2.5 text-sm text-[#94A3B8]">
              <li>Multi-Tenant Firestore Isolation</li>
              <li>Modular Cloud Telephony Webhooks</li>
              <li>Meta WhatsApp Cloud API Ready</li>
              <li>INR GST-Compliant Invoicing</li>
            </ul>
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-3 text-xs text-[#64748B] sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 CALLFLOW Technologies Pvt. Ltd. All rights reserved.</p>
          <p>Asia/Kolkata (IST) Operations · Landing Page Preview</p>
        </div>
      </div>
    </footer>
  );
}
