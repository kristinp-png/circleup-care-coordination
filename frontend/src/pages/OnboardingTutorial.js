import React, { useState } from 'react';
import { Button } from '../components/ui/button';
import { Card, CardContent } from '../components/ui/card';
import { Users, Heart, Calendar, BookOpen, MessageCircle, X } from 'lucide-react';

const OnboardingTutorial = ({ onComplete }) => {
  const [step, setStep] = useState(0);

  const steps = [
    {
      icon: <Users className="w-12 h-12 text-cyan-600" />,
      title: 'Welcome to Ring Theory',
      description: 'CircleUpSquad uses Ring Theory to organize support: comfort flows IN, stress flows OUT.',
      details: [
        'Inner Circle (You/Patient): At the center, express needs freely',
        'Middle Circle (Primary Caregivers): Provide direct support',
        'Outer Circle (Extended Support): Offer practical help'
      ]
    },
    {
      icon: <MessageCircle className="w-12 h-12 text-emerald-600" />,
      title: 'Circle Feed',
      description: 'Share updates and needs with your support circle.',
      details: [
        'Inner circle posts reach middle circle first',
        'Support flows inward—no unsolicited advice',
        'Everyone sees what they need to see'
      ]
    },
    {
      icon: <Calendar className="w-12 h-12 text-cyan-600" />,
      title: 'Tasks & Calendar',
      description: 'Coordinate care with shared tasks and appointments.',
      details: [
        'Assign tasks to circle members',
        'Track appointments and reminders',
        'Everyone stays on the same page'
      ]
    },
    {
      icon: <Heart className="w-12 h-12 text-emerald-600" />,
      title: 'Care Pulse & Reflection',
      description: 'Check in on wellbeing and practice self-reflection.',
      details: [
        'Quick mood check-ins for awareness',
        'Private reflection space for inner circle',
        'AI-powered Ring Theory guidance'
      ]
    },
    {
      icon: <BookOpen className="w-12 h-12 text-cyan-600" />,
      title: 'Resource Library',
      description: 'Access micro-lessons on Ring Theory, self-care, and communication.',
      details: [
        'Ring-specific resources',
        'Text-based lessons',
        'Learn at your own pace'
      ]
    }
  ];

  const currentStep = steps[step];

  const handleNext = () => {
    if (step < steps.length - 1) {
      setStep(step + 1);
    } else {
      onComplete();
    }
  };

  const handleSkip = () => {
    onComplete();
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4" data-testid="onboarding-tutorial">
      <Card className="max-w-2xl w-full glass-dark border-cyan-200 shadow-2xl slide-up">
        <CardContent className="p-8">
          <div className="flex justify-between items-start mb-6">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-4">
                {steps.map((_, idx) => (
                  <div
                    key={idx}
                    className={`h-1.5 flex-1 rounded-full transition-all ${
                      idx <= step ? 'bg-gradient-to-r from-cyan-500 to-emerald-500' : 'bg-gray-200'
                    }`}
                  />
                ))}
              </div>
            </div>
            <button
              onClick={handleSkip}
              className="ml-4 text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="text-center space-y-6">
            <div className="flex justify-center">
              <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-6 shadow-lg">
                {currentStep.icon}
              </div>
            </div>

            <div className="space-y-3">
              <h2 className="text-3xl font-bold text-gray-900">{currentStep.title}</h2>
              <p className="text-lg text-gray-600">{currentStep.description}</p>
            </div>

            <div className="bg-white/60 rounded-xl p-6 text-left space-y-3">
              {currentStep.details.map((detail, idx) => (
                <div key={idx} className="flex items-start gap-3">
                  <div className="w-1.5 h-1.5 rounded-full bg-cyan-600 mt-2 flex-shrink-0" />
                  <p className="text-gray-700">{detail}</p>
                </div>
              ))}
            </div>

            <div className="flex gap-4 justify-center pt-4">
              {step > 0 && (
                <Button
                  variant="outline"
                  onClick={() => setStep(step - 1)}
                  className="px-8"
                >
                  Back
                </Button>
              )}
              <Button
                data-testid="onboarding-next-btn"
                onClick={handleNext}
                className="btn-primary px-8"
              >
                {step < steps.length - 1 ? 'Next' : 'Get Started'}
              </Button>
            </div>

            <p className="text-sm text-gray-500">
              Step {step + 1} of {steps.length}
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default OnboardingTutorial;