import { FaFacebook, FaTwitter, FaInstagram, FaLinkedin, FaPhone, FaEnvelope, FaMapMarkerAlt } from 'react-icons/fa';

const Footer = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-gray-900 text-white mt-16">
      {/* Main Footer Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          
          {/* Brand Section */}
          <div>
            <div className="flex items-center gap-2 mb-4">
              <div className="w-10 h-10 bg-green-600 rounded-xl flex items-center justify-center text-white text-xl">
                🎓
              </div>
              <h2 className="text-2xl font-extrabold tracking-tight">
                Campus<span className="text-green-600">Mart</span>
              </h2>
            </div>
            <p className="text-gray-400 text-sm leading-relaxed">
              Your go-to marketplace for campus essentials, sports equipment, and community events.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-lg font-semibold mb-4">Quick Links</h3>
            <ul className="space-y-2">
              <li><a href="#" className="text-gray-400 hover:text-green-600 transition-colors">Home</a></li>
              <li><a href="#" className="text-gray-400 hover:text-green-600 transition-colors">Products</a></li>
              <li><a href="#" className="text-gray-400 hover:text-green-600 transition-colors">Events</a></li>
              <li><a href="#" className="text-gray-400 hover:text-green-600 transition-colors">Sports</a></li>
              <li><a href="#" className="text-gray-400 hover:text-green-600 transition-colors">Profile</a></li>
            </ul>
          </div>

          {/* Support */}
          <div>
            <h3 className="text-lg font-semibold mb-4">Support</h3>
            <ul className="space-y-2">
              <li><a href="#" className="text-gray-400 hover:text-green-600 transition-colors">Help Center</a></li>
              <li><a href="#" className="text-gray-400 hover:text-green-600 transition-colors">Privacy Policy</a></li>
              <li><a href="#" className="text-gray-400 hover:text-green-600 transition-colors">Terms of Service</a></li>
              <li><a href="#" className="text-gray-400 hover:text-green-600 transition-colors">Contact Us</a></li>
              <li><a href="#" className="text-gray-400 hover:text-green-600 transition-colors">FAQs</a></li>
            </ul>
          </div>

          {/* Contact Info */}
          <div>
            <h3 className="text-lg font-semibold mb-4">Contact</h3>
            <ul className="space-y-3">
              <li className="flex items-center gap-2 text-gray-400">
                <FaPhone className="text-green-600" size={16} />
                <span>+94 (0) 11 234 5678</span>
              </li>
              <li className="flex items-center gap-2 text-gray-400">
                <FaEnvelope className="text-green-600" size={16} />
                <span>info@campusmart.com</span>
              </li>
              <li className="flex items-center gap-2 text-gray-400">
                <FaMapMarkerAlt className="text-green-600" size={16} />
                <span>Campus University, City</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Divider */}
        <div className="border-t border-gray-800 pt-8">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            
            {/* Copyright */}
            <p className="text-gray-400 text-sm">
              © {currentYear} CampusMart. All rights reserved.
            </p>

            {/* Social Links */}
            <div className="flex items-center gap-4">
              <a href="#" className="text-gray-400 hover:text-green-600 transition-colors" title="Facebook">
                <FaFacebook size={20} />
              </a>
              <a href="#" className="text-gray-400 hover:text-green-600 transition-colors" title="Twitter">
                <FaTwitter size={20} />
              </a>
              <a href="#" className="text-gray-400 hover:text-green-600 transition-colors" title="Instagram">
                <FaInstagram size={20} />
              </a>
              <a href="#" className="text-gray-400 hover:text-green-600 transition-colors" title="LinkedIn">
                <FaLinkedin size={20} />
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
