import React from 'react';
import { FaShieldAlt } from 'react-icons/fa';

const ProfileStrengthMeter = ({ profileStrength }) => {
  if (!profileStrength) return null;

  const { percentage, fields } = profileStrength;

  const getColorClass = () => {
    if (percentage < 40) return 'bg-red-500';
    if (percentage < 80) return 'bg-yellow-500';
    return 'bg-green-500';
  };

  const getMessage = () => {
    if (percentage === 100) return '🎉 Perfect! Your profile is fully complete.';
    if (percentage >= 80) return '🔥 Almost there! Just a few more details.';
    if (percentage >= 60) return '👍 Good progress! Keep filling in the details.';
    if (percentage >= 40) return '⚡ Your profile needs more info to build trust.';
    return '🚀 Start completing your profile to be trusted by buyers!';
  };

  return (
    <div className="bg-white rounded-xl shadow-md p-6 mb-8 w-full border border-gray-100">
      <div className="flex justify-between items-center mb-4">
        <div>
          <div className="text-lg font-bold text-gray-800 flex items-center gap-2">
            <FaShieldAlt className="text-blue-600" /> Profile Strength
          </div>
          <div className="text-sm text-gray-500 mt-1">
            {getMessage()}
          </div>
        </div>
        <div className="text-2xl font-black text-gray-800">{percentage}%</div>
      </div>

      {/* Progress Bar */}
      <div className="w-full bg-gray-200 rounded-full h-3 mb-6 overflow-hidden">
        <div
          className={`h-3 rounded-full transition-all duration-500 ${getColorClass()}`}
          style={{ width: `${percentage}%` }}
        />
      </div>

      {/* Field Checklist */}
      <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {fields.map((field) => (
          <li key={field.key} className="flex items-center text-sm p-2 rounded bg-gray-50">
            <span className="mr-3 text-lg">{field.filled ? '✅' : '❌'}</span>
            <span className={`flex-1 font-medium ${field.filled ? 'text-gray-700' : 'text-gray-800'}`}>
              {field.label}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default ProfileStrengthMeter;
