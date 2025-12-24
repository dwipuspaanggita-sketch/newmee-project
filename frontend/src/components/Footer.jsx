import React from 'react';
import { Link } from 'react-router-dom';
import { Mail, Phone, MapPin, Instagram, ExternalLink } from 'lucide-react';
import { siteInfo } from '../utils/mock';

const Footer = () => {
  return (
    <footer className="bg-[#1a1a1a] text-gray-300 pt-16 pb-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-12">
          {/* About */}
          <div className="space-y-4">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-br from-yellow-400 to-yellow-500 rounded-full flex items-center justify-center">
                <span className="text-lg font-bold text-[#1a1a1a]">N</span>
              </div>
              <div>
                <h3 className="text-white text-lg font-bold">NEWME CLASS</h3>
                <p className="text-yellow-400 text-xs">{siteInfo.tagline}</p>
              </div>
            </div>
            <p className="text-sm text-gray-400">
              {siteInfo.companyName} - Membangun kemitraan edukasi jatidiri strategis untuk menciptakan Indonesia yang cakap & bahagia.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-white font-semibold mb-4 text-lg">Menu</h4>
            <ul className="space-y-2">
              <li>
                <Link to="/" className="text-sm hover:text-yellow-400 transition-colors flex items-center space-x-2">
                  <span>Beranda</span>
                </Link>
              </li>
              <li>
                <Link to="/company-profile" className="text-sm hover:text-yellow-400 transition-colors flex items-center space-x-2">
                  <span>Company Profile</span>
                </Link>
              </li>
              <li>
                <Link to="/kelas-gali-bakat" className="text-sm hover:text-yellow-400 transition-colors flex items-center space-x-2">
                  <span>Kelas Gali Bakat</span>
                </Link>
              </li>
              <li>
                <Link to="/newme-test" className="text-sm hover:text-yellow-400 transition-colors flex items-center space-x-2">
                  <span>NEWME Test</span>
                </Link>
              </li>
              <li>
                <Link to="/contact" className="text-sm hover:text-yellow-400 transition-colors flex items-center space-x-2">
                  <span>Kontak</span>
                </Link>
              </li>
            </ul>
          </div>

          {/* Services */}
          <div>
            <h4 className="text-white font-semibold mb-4 text-lg">Layanan</h4>
            <ul className="space-y-2">
              <li>
                <Link to="/newme-test" className="text-sm hover:text-yellow-400 transition-colors">
                  NEWME TEST
                </Link>
              </li>
              <li>
                <Link to="/services/clinic" className="text-sm hover:text-yellow-400 transition-colors">
                  NEWME CLINIC
                </Link>
              </li>
              <li>
                <Link to="/services/class" className="text-sm hover:text-yellow-400 transition-colors">
                  NEWME CLASS
                </Link>
              </li>
              <li>
                <Link to="/services/gallery" className="text-sm hover:text-yellow-400 transition-colors">
                  NEWME GALLERY
                </Link>
              </li>
              <li>
                <Link to="/services/net" className="text-sm hover:text-yellow-400 transition-colors">
                  NEWME NET
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact Info */}
          <div>
            <h4 className="text-white font-semibold mb-4 text-lg">Kontak Kami</h4>
            <ul className="space-y-3">
              <li className="flex items-start space-x-3">
                <Phone className="w-5 h-5 text-yellow-400 flex-shrink-0 mt-0.5" />
                <a href={`tel:${siteInfo.phone}`} className="text-sm hover:text-yellow-400 transition-colors">
                  {siteInfo.phone}
                </a>
              </li>
              <li className="flex items-start space-x-3">
                <Mail className="w-5 h-5 text-yellow-400 flex-shrink-0 mt-0.5" />
                <a href={`mailto:${siteInfo.email}`} className="text-sm hover:text-yellow-400 transition-colors">
                  {siteInfo.email}
                </a>
              </li>
              <li className="flex items-start space-x-3">
                <Instagram className="w-5 h-5 text-yellow-400 flex-shrink-0 mt-0.5" />
                <a href="https://instagram.com/newmeclass" target="_blank" rel="noopener noreferrer" className="text-sm hover:text-yellow-400 transition-colors">
                  {siteInfo.instagram}
                </a>
              </li>
              <li className="flex items-start space-x-3">
                <ExternalLink className="w-5 h-5 text-yellow-400 flex-shrink-0 mt-0.5" />
                <a href={`https://${siteInfo.website}`} target="_blank" rel="noopener noreferrer" className="text-sm hover:text-yellow-400 transition-colors">
                  {siteInfo.website}
                </a>
              </li>
              <li className="flex items-start space-x-3">
                <MapPin className="w-5 h-5 text-yellow-400 flex-shrink-0 mt-0.5" />
                <span className="text-sm">{siteInfo.address}</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="border-t border-gray-800 pt-8">
          <div className="flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0">
            <p className="text-sm text-gray-500">
              &copy; {new Date().getFullYear()} {siteInfo.companyName}. All rights reserved.
            </p>
            <div className="flex items-center space-x-4">
              <span className="text-sm text-gray-500">Didirikan: {siteInfo.foundingDate}</span>
              <span className="text-gray-700">|</span>
              <span className="text-sm text-gray-500">Diluncurkan: {siteInfo.launchDate} di {siteInfo.launchCity}</span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;