import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { API, BACKEND_URL } from "@/App";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Sparkles, Users, Award, ArrowRight, CheckCircle } from "lucide-react";

const HomePage = () => {
  const [settings, setSettings] = useState(null);
  const [banners, setBanners] = useState([]);

  useEffect(() => {
    fetchSettings();
    fetchBanners();
  }, []);

  const fetchSettings = async () => {
    try {
      const response = await axios.get(`${API}/settings`);
      setSettings(response.data);
      // Update document title for SEO
      if (response.data.siteTitle) {
        document.title = response.data.siteTitle;
      }
      // Update meta description
      if (response.data.seoMetaDescription) {
        let metaDesc = document.querySelector('meta[name="description"]');
        if (!metaDesc) {
          metaDesc = document.createElement('meta');
          metaDesc.name = 'description';
          document.head.appendChild(metaDesc);
        }
        metaDesc.content = response.data.seoMetaDescription;
      }
      // Update meta keywords
      if (response.data.seoKeywords) {
        let metaKeywords = document.querySelector('meta[name="keywords"]');
        if (!metaKeywords) {
          metaKeywords = document.createElement('meta');
          metaKeywords.name = 'keywords';
          document.head.appendChild(metaKeywords);
        }
        metaKeywords.content = response.data.seoKeywords;
      }
    } catch (error) {
      console.error('Error fetching settings:', error);
    }
  };

  const fetchBanners = async () => {
    try {
      const response = await axios.get(`${API}/banners?isActive=true`);
      setBanners(response.data);
    } catch (error) {
      console.error('Error fetching banners:', error);
    }
  };

  return (
    <div className="min-h-screen bg-gray-900">
      {/* Header */}
      <header className="bg-gray-800 border-b border-gray-700">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2">
            {settings?.logoUrl && (
              <img src={`${BACKEND_URL}${settings.logoUrl}`} alt="Logo" className="h-10" />
            )}
            <h1 className="text-2xl font-bold text-yellow-400">{settings?.siteName || 'NEWME CLASS'}</h1>
          </div>
          <nav className="flex items-center gap-4">
            <Link to="/test" className="text-gray-300 hover:text-yellow-400 transition">NEWME Test</Link>
            <Link to="/admin/login" className="text-gray-300 hover:text-yellow-400 transition">Admin</Link>
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-20 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-4xl md:text-5xl font-bold text-white mb-6">
            Temukan <span className="text-yellow-400">Talenta</span> Terbaikmu
          </h2>
          <p className="text-xl text-gray-300 mb-8">
            {settings?.siteDescription || 'Platform pengembangan talenta dan potensi diri'}
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/test">
              <Button size="lg" className="bg-yellow-400 hover:bg-yellow-500 text-gray-900 font-semibold">
                Mulai Test Gratis <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Banners */}
      {banners.length > 0 && (
        <section className="py-12 px-4 bg-gray-800">
          <div className="max-w-7xl mx-auto">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {banners.map((banner) => (
                <Card key={banner._id} className="bg-gray-700 border-gray-600 overflow-hidden">
                  {banner.imageUrl && (
                    <img 
                      src={`${BACKEND_URL}${banner.imageUrl}`} 
                      alt={banner.title} 
                      className="w-full h-48 object-cover"
                    />
                  )}
                  <CardContent className="p-4">
                    <h3 className="text-lg font-semibold text-white">{banner.title}</h3>
                    {banner.description && (
                      <p className="text-gray-400 mt-2">{banner.description}</p>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Features */}
      <section className="py-20 px-4">
        <div className="max-w-7xl mx-auto">
          <h3 className="text-3xl font-bold text-center text-white mb-12">Mengapa NEWME Test?</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <Card className="bg-gray-800 border-gray-700">
              <CardHeader>
                <Sparkles className="h-12 w-12 text-yellow-400 mb-4" />
                <CardTitle className="text-white">Test Gratis</CardTitle>
              </CardHeader>
              <CardContent className="text-gray-400">
                Coba test dasar gratis untuk mengenal potensi dirimu tanpa perlu bayar apapun.
              </CardContent>
            </Card>
            <Card className="bg-gray-800 border-gray-700">
              <CardHeader>
                <Award className="h-12 w-12 text-yellow-400 mb-4" />
                <CardTitle className="text-white">Analisis Mendalam</CardTitle>
              </CardHeader>
              <CardContent className="text-gray-400">
                Dapatkan analisis lengkap dengan test premium yang mencakup semua aspek talenta.
              </CardContent>
            </Card>
            <Card className="bg-gray-800 border-gray-700">
              <CardHeader>
                <Users className="h-12 w-12 text-yellow-400 mb-4" />
                <CardTitle className="text-white">Bimbingan Expert</CardTitle>
              </CardHeader>
              <CardContent className="text-gray-400">
                Konsultasi dengan ahli untuk memaksimalkan potensi dan bakat yang kamu miliki.
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-4 bg-gradient-to-r from-yellow-500 to-yellow-400">
        <div className="max-w-4xl mx-auto text-center">
          <h3 className="text-3xl font-bold text-gray-900 mb-6">Siap Menemukan Talentamu?</h3>
          <p className="text-gray-800 mb-8 text-lg">Mulai dengan test gratis atau langsung ke test premium untuk hasil lebih lengkap.</p>
          <Link to="/test">
            <Button size="lg" className="bg-gray-900 hover:bg-gray-800 text-white">
              Mulai Sekarang
            </Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-800 py-12 px-4">
        <div className="max-w-7xl mx-auto text-center">
          <p className="text-gray-400">
            {settings?.address}<br />
            Email: {settings?.email} | WhatsApp: {settings?.phone}
          </p>
          <p className="text-gray-500 mt-4">
            &copy; {new Date().getFullYear()} {settings?.siteName || 'NEWME CLASS'}. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default HomePage;
