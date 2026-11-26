import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { Heart, Users, Shield } from 'lucide-react';

const SplashScreen = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex items-center justify-center px-4" data-testid="splash-screen">
      <div className="max-w-4xl w-full text-center space-y-8 fade-in">
        {/* Logo/Icon */}
        <div className="flex justify-center mb-8">
          <div className="relative">
            <div className="absolute inset-0 bg-gradient-to-r from-cyan-400 to-emerald-400 blur-2xl opacity-30 rounded-full"></div>
            <div className="relative bg-white/80 backdrop-blur-sm rounded-full p-6 shadow-2xl">
              <Heart className="w-16 h-16 text-cyan-600" fill="currentColor" />
            </div>
          </div>
        </div>

        {/* Main Heading */}
        <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold text-gray-900 leading-tight">
          CircleUp<span className="text-cyan-600">Squad</span>
        </h1>
        
        <p className="text-lg sm:text-xl text-gray-600 max-w-2xl mx-auto">
          Support flows in. Comfort stays close. Care built on Ring Theory.
        </p>

        {/* Features */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-12 mb-12">
          <div className="glass rounded-2xl p-6 space-y-3">
            <div className="w-12 h-12 bg-gradient-to-br from-cyan-500 to-cyan-600 rounded-xl flex items-center justify-center mx-auto">
              <Users className="w-6 h-6 text-white" />
            </div>
            <h3 className="font-semibold text-lg text-gray-900">Ring-Based Support</h3>
            <p className="text-sm text-gray-600">Inner, Middle, Outer rings ensure support flows the right way</p>
          </div>

          <div className="glass rounded-2xl p-6 space-y-3">
            <div className="w-12 h-12 bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-xl flex items-center justify-center mx-auto">
              <Shield className="w-6 h-6 text-white" />
            </div>
            <h3 className="font-semibold text-lg text-gray-900">Privacy First</h3>
            <p className="text-sm text-gray-600">Control who sees what with ring-aware permissions</p>
          </div>

          <div className="glass rounded-2xl p-6 space-y-3">
            <div className="w-12 h-12 bg-gradient-to-br from-cyan-500 to-emerald-500 rounded-xl flex items-center justify-center mx-auto">
              <Heart className="w-6 h-6 text-white" />
            </div>
            <h3 className="font-semibold text-lg text-gray-900">AI Care Guide</h3>
            <p className="text-sm text-gray-600">Ring Theory-trained suggestions for better care</p>
          </div>
        </div>

        {/* CTA Button */}
        <div>
          <Button
            data-testid="get-started-btn"
            size="lg"
            className="btn-primary text-lg px-8 py-6"
            onClick={() => navigate('/auth')}
          >
            Get Started
          </Button>
        </div>

        <p className="text-sm text-gray-500 mt-6">
          Already have an account?{' '}
          <button
            onClick={() => navigate('/auth')}
            className="text-cyan-600 hover:text-cyan-700 font-medium"
          >
            Sign In
          </button>
        </p>
      </div>
    </div>
  );
};

export default SplashScreen;