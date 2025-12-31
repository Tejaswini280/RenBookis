import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Star, Zap, Building } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export const MarketingPricing: React.FC = () => {
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('yearly');
  const navigate = useNavigate();

  const plans = [
    {
      name: 'Basic',
      price: { monthly: 0, yearly: 0 },
      description: 'Perfect for freelancers and small businesses getting started',
      icon: Star,
      features: [
        'Up to 100 expenses per month',
        'Basic expense categorization',
        'Mobile app access',
        'Email support',
        'Basic reporting',
        'Single user account',
      ],
      limitations: [
        'No advanced analytics',
        'Limited integrations',
        'No custom workflows',
      ],
      cta: 'Get Started Free',
      popular: false,
      color: 'gray',
    },
    {
      name: 'Pro',
      price: { monthly: 29, yearly: 24 },
      description: 'Ideal for growing businesses with advanced needs',
      icon: Zap,
      features: [
        'Unlimited expenses',
        'Advanced AI categorization',
        'Multi-user collaboration',
        'Priority email support',
        'Advanced analytics & reporting',
        'Custom workflows',
        'API access',
        'Advanced integrations',
        'Receipt OCR scanning',
      ],
      limitations: [],
      cta: 'Start Pro Trial',
      popular: true,
      color: 'blue',
    },
    {
      name: 'Plus',
      price: { monthly: 79, yearly: 65 },
      description: 'For established businesses requiring enterprise features',
      icon: Building,
      features: [
        'Everything in Pro',
        'Unlimited users',
        'Advanced security & compliance',
        'Dedicated account manager',
        'Custom integrations',
        'Advanced audit trails',
        'Priority phone support',
        'SLA guarantee',
        'White-label options',
      ],
      limitations: [],
      cta: 'Contact Sales',
      popular: false,
      color: 'indigo',
    },
  ];

  const savings = billingCycle === 'yearly' ? 20 : 0;

  const handlePlanSelection = (planName: string) => {
    if (planName === 'Plus') {
      // Scroll to contact section
      const contactSection = document.getElementById('contact');
      if (contactSection) {
        contactSection.scrollIntoView({ behavior: 'smooth' });
      }
    } else {
      navigate(`/register?plan=${planName.toLowerCase()}`);
    }
  };

  return (
    <section id="pricing" className="py-24 bg-white dark:bg-slate-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <h2 className="text-4xl md:text-5xl font-bold text-gray-900 dark:text-gray-100 mb-6">
            Simple, Transparent
            <span className="block bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
              Pricing
            </span>
          </h2>
          <p className="text-xl text-gray-600 dark:text-gray-300 max-w-3xl mx-auto mb-8">
            Choose the perfect plan for your business. All plans include our core features
            with no hidden fees or surprise charges.
          </p>

          {/* Billing Toggle */}
          <div className="inline-flex items-center bg-gray-100 dark:bg-slate-800 rounded-lg p-1 mb-8 whitespace-nowrap">
            <button
              onClick={() => setBillingCycle('monthly')}
              className={`px-6 py-2 rounded-md font-medium transition-colors duration-200 whitespace-nowrap ${
                billingCycle === 'monthly'
                  ? 'bg-white dark:bg-slate-700 text-gray-900 dark:text-gray-100 shadow-sm'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100'
              }`}
            >
              Monthly
            </button>
            <button
              onClick={() => setBillingCycle('yearly')}
              className={`px-6 py-2 rounded-md font-medium transition-colors duration-200 whitespace-nowrap ${
                billingCycle === 'yearly'
                  ? 'bg-white dark:bg-slate-700 text-gray-900 dark:text-gray-100 shadow-sm'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100'
              }`}
            >
              Yearly
              <span className="ml-2 text-xs bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300 px-2 py-1 rounded-full">
                Save {savings}%
              </span>
            </button>
          </div>
        </motion.div>

        {/* Pricing Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto">
          {plans.map((plan, index) => (
            <motion.div
              key={plan.name}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: index * 0.1 }}
              viewport={{ once: true }}
              className={`relative bg-white dark:bg-slate-800 rounded-lg p-6 shadow-lg hover:shadow-xl transition-all duration-300 ${
                plan.popular
                  ? 'border-2 border-blue-500 shadow-xl scale-105'
                  : 'hover:scale-105 border border-gray-200 dark:border-slate-700'
              }`}
            >
              {plan.popular && (
                <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                  <span className="bg-blue-500 text-white px-4 py-1 rounded-full text-sm font-medium">
                    Most Popular
                  </span>
                </div>
              )}

              <div className="text-center mb-6">
                <div className={`inline-flex items-center justify-center w-12 h-12 rounded-lg mb-4 ${
                  plan.color === 'blue' ? 'bg-blue-100 dark:bg-blue-900' :
                  plan.color === 'indigo' ? 'bg-indigo-100 dark:bg-indigo-900' :
                  'bg-gray-100 dark:bg-gray-800'
                }`}>
                  <plan.icon className={`h-6 w-6 ${
                    plan.color === 'blue' ? 'text-blue-600' :
                    plan.color === 'indigo' ? 'text-indigo-600' :
                    'text-gray-600'
                  }`} />
                </div>

                <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-2">{plan.name}</h3>
                <p className="text-gray-600 dark:text-gray-400 text-sm mb-4">{plan.description}</p>

                <div className="mb-6">
                  <div className="flex items-baseline justify-center">
                    <span className="text-4xl font-bold text-gray-900 dark:text-gray-100">
                      ${plan.price[billingCycle]}
                    </span>
                    {plan.price[billingCycle] > 0 && (
                      <span className="text-gray-600 dark:text-gray-400 ml-2">
                        /{billingCycle === 'monthly' ? 'month' : 'month'}
                      </span>
                    )}
                  </div>
                  {billingCycle === 'yearly' && plan.price.yearly > 0 && (
                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                      Billed ${plan.price.yearly * 12} annually
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-4 mb-8">
                {plan.features.map((feature, featureIndex) => (
                  <motion.div
                    key={feature}
                    initial={{ opacity: 0, x: -10 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1 + featureIndex * 0.05 }}
                    viewport={{ once: true }}
                    className="flex items-start space-x-3"
                  >
                    <Check className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                    <span className="text-gray-700 dark:text-gray-300 text-sm">{feature}</span>
                  </motion.div>
                ))}
              </div>

              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => handlePlanSelection(plan.name)}
                className={`w-full py-3 px-6 rounded-lg font-medium transition-colors duration-200 whitespace-nowrap ${
                  plan.popular
                    ? 'bg-blue-600 text-white hover:bg-blue-700'
                    : plan.color === 'indigo'
                    ? 'bg-indigo-600 text-white hover:bg-indigo-700'
                    : 'bg-gray-600 text-white hover:bg-gray-700'
                }`}
              >
                {plan.cta}
              </motion.button>

              {plan.limitations.length > 0 && (
                <div className="mt-4 pt-4 border-t border-gray-200 dark:border-slate-700">
                  <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">Not included:</p>
                  <ul className="space-y-1">
                    {plan.limitations.map((limitation) => (
                      <li key={limitation} className="text-xs text-gray-500 dark:text-gray-400 flex items-center">
                        <span className="w-1 h-1 bg-gray-400 rounded-full mr-2"></span>
                        {limitation}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </motion.div>
          ))}
        </div>

        {/* FAQ Section */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.3 }}
          viewport={{ once: true }}
          className="mt-20 max-w-3xl mx-auto"
        >
          <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-100 text-center mb-8">
            Frequently Asked Questions
          </h3>

          <div className="space-y-6">
            <div className="bg-white dark:bg-slate-800 rounded-lg p-6 shadow-lg">
              <h4 className="font-semibold text-gray-900 dark:text-gray-100 mb-2">
                Can I change plans at any time?
              </h4>
              <p className="text-gray-600 dark:text-gray-400 text-sm">
                Yes! You can upgrade or downgrade your plan at any time. Changes take effect
                immediately, and we'll prorate any charges.
              </p>
            </div>

            <div className="bg-white dark:bg-slate-800 rounded-lg p-6 shadow-lg">
              <h4 className="font-semibold text-gray-900 dark:text-gray-100 mb-2">
                Is there a free trial?
              </h4>
              <p className="text-gray-600 dark:text-gray-400 text-sm">
                Absolutely! Start with a 14-day free trial of our Pro plan. No credit card required.
                Upgrade anytime during or after your trial.
              </p>
            </div>

            <div className="bg-white dark:bg-slate-800 rounded-lg p-6 shadow-lg">
              <h4 className="font-semibold text-gray-900 dark:text-gray-100 mb-2">
                What payment methods do you accept?
              </h4>
              <p className="text-gray-600 dark:text-gray-400 text-sm">
                We accept all major credit cards (Visa, MasterCard, American Express),
                PayPal, and bank transfers for annual plans.
              </p>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};
