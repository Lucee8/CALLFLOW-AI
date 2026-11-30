import { useState } from 'react';
import { BenefitsSection } from '../../components/landing/BenefitsSection';
import { DemoRequestModal } from '../../components/landing/DemoRequestModal';
import { FeaturesSection } from '../../components/landing/FeaturesSection';
import { Footer } from '../../components/landing/Footer';
import { HeroSection } from '../../components/landing/HeroSection';
import { LeadCaptureSection } from '../../components/landing/LeadCaptureSection';
import { Navbar } from '../../components/landing/Navbar';
import { PricingSection } from '../../components/landing/PricingSection';
import { WorkflowSimulator } from '../../components/landing/WorkflowSimulator';

export function LandingPage() {
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<string | undefined>(undefined);

  function handleOpenModal(planName?: string) {
    setSelectedPlan(planName);
    setModalOpen(true);
  }

  return (
    <div className="min-h-screen bg-[#090C10] text-[#F3F6FA]">
      <Navbar onRequestAccess={() => handleOpenModal()} />
      <main>
        <HeroSection onRequestAccess={() => handleOpenModal()} />
        <WorkflowSimulator />
        <BenefitsSection />
        <FeaturesSection />
        <PricingSection onSelectPlan={(planName) => handleOpenModal(planName)} />
        <LeadCaptureSection />
      </main>
      <Footer />
      <DemoRequestModal
        isOpen={modalOpen}
        selectedPlan={selectedPlan}
        onClose={() => setModalOpen(false)}
      />
    </div>
  );
}
