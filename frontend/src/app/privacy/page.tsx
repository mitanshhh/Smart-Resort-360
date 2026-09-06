import React from 'react';
import Link from 'next/link';
import { ArrowLeft, Shield } from 'lucide-react';
import { Button } from '@/components/ui/button';

export const metadata = {
  title: 'Privacy Policy | Smart Resort 360',
  description: 'Privacy Policy and Data Collection disclosures for Grand Paradise Resort.',
};

export default function PrivacyPolicyPage() {
  return (
    <main className="min-h-screen bg-[#FAF8F5] text-[#1C1C1E] font-sans selection:bg-primary/20 selection:text-primary">
      {/* Header */}
      <header className="sticky top-0 z-40 w-full bg-white/80 backdrop-blur-md border-b border-gray-100/50">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center gap-4">
          <Link href="/">
            <Button variant="ghost" size="icon" className="h-10 w-10 rounded-full hover:bg-gray-100 text-gray-500">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-primary" />
            <h1 className="font-display font-bold text-lg tracking-tight text-gray-900">Privacy Policy</h1>
          </div>
        </div>
      </header>

      {/* Content */}
      <div className="max-w-3xl mx-auto px-6 py-12 space-y-12">
        <div className="space-y-4">
          <h2 className="text-3xl font-display font-bold text-gray-900">Privacy & Data Collection Policy</h2>
          <p className="text-sm text-gray-500 font-medium uppercase tracking-widest">Last Updated: September 2026</p>
        </div>

        <section className="space-y-4">
          <h3 className="text-xl font-bold text-gray-900">1. Data We Collect</h3>
          <p className="text-gray-600 leading-relaxed">
            When you use the Smart Resort 360 Digital Concierge as a guest or staff member, we collect information necessary to provide resort services. This includes:
          </p>
          <ul className="list-disc pl-5 text-gray-600 space-y-2 leading-relaxed">
            <li><strong>Identity Data:</strong> Your name, room number, and phone number provided at check-in.</li>
            <li><strong>Service Data:</strong> Requests for room service, housekeeping, amenities, or restaurant orders.</li>
            <li><strong>Communication Data:</strong> Chat logs, feedback, and interactions with our digital concierge.</li>
            <li><strong>Technical Data:</strong> Basic device information required to deliver the Progressive Web App (PWA) experience securely.</li>
          </ul>
        </section>

        <section className="space-y-4">
          <h3 className="text-xl font-bold text-gray-900">2. How We Use Your Data</h3>
          <p className="text-gray-600 leading-relaxed">
            Your data is strictly used for operational purposes within Grand Paradise Resort. We use this information to route your requests to the correct department (e.g., Housekeeping, Kitchen), verify your identity for room charges, and improve your overall stay experience.
          </p>
        </section>

        <section className="space-y-4 p-6 bg-blue-50/50 rounded-3xl border border-blue-100">
          <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <span className="text-blue-500 text-2xl leading-none">✨</span>
            3. AI & LLM Processing Disclosure
          </h3>
          <p className="text-gray-600 leading-relaxed">
            To provide 24/7 instant assistance, this platform utilizes Artificial Intelligence (AI) and Large Language Models (LLMs). By using the digital concierge chat or submitting feedback, you acknowledge that:
          </p>
          <ul className="list-disc pl-5 text-gray-600 space-y-2 leading-relaxed">
            <li>Your chat messages and feedback text are processed by third-party AI providers (such as Groq) to generate responses and classify sentiment.</li>
            <li>We do not use your personal identity data (name, phone number) to train these public models.</li>
            <li>Automated systems may flag certain keywords (e.g., self-harm or emergencies) to immediately alert human staff for intervention.</li>
          </ul>
        </section>

        <section className="space-y-4">
          <h3 className="text-xl font-bold text-gray-900">4. Data Security</h3>
          <p className="text-gray-600 leading-relaxed">
            We implement robust security measures to protect your data. All traffic is encrypted via HTTPS. Our storage buckets and databases are strictly private and accessible only by authenticated enterprise systems.
          </p>
        </section>

        <section className="space-y-4">
          <h3 className="text-xl font-bold text-gray-900">5. Contact Us</h3>
          <p className="text-gray-600 leading-relaxed">
            If you have questions about this policy or wish to request the deletion of your data after your stay, please contact the front desk or email us at <a href="mailto:privacy@grandparadise.demo" className="text-primary hover:underline font-medium">privacy@grandparadise.demo</a>.
          </p>
        </section>

        <div className="pt-8 border-t border-gray-100">
          <p className="text-sm text-gray-400 text-center">
            Grand Paradise Resort • Powered by Smart Resort 360
          </p>
        </div>
      </div>
    </main>
  );
}
