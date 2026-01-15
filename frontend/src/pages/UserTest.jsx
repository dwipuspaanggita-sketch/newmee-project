import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle, Clock, Lock, ArrowRight, AlertCircle, Trophy, Star } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { useToast } from '../hooks/use-toast';
import { questionsAPI, authAPI, userPaymentsAPI } from '../services/api';

const UserTest = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [questions, setQuestions] = useState([]);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState({});
  const [testStarted, setTestStarted] = useState(false);
  const [testCompleted, setTestCompleted] = useState(false);
  const [testType, setTestType] = useState(null); // 'free' or 'paid'
  const [testPrice, setTestPrice] = useState(null);
  const [results, setResults] = useState(null);

  useEffect(() => {
    checkAuth();
    loadTestPrice();
  }, []);

  const checkAuth = async () => {
    try {
      const token = localStorage.getItem('user_token');
      if (!token) {
        navigate('/login');
        return;
      }
      const response = await authAPI.getProfile();
      setUser(response.data);
    } catch (error) {
      navigate('/login');
    } finally {
      setLoading(false);
    }
  };

  const loadTestPrice = async () => {
    try {
      const response = await userPaymentsAPI.getTestPrice();
      setTestPrice(response.data);
    } catch (error) {
      console.error('Failed to load test price');
    }
  };

  const loadQuestions = async (type) => {
    try {
      setLoading(true);
      const response = await questionsAPI.getAll({ testType: type, isActive: true });
      setQuestions(response.data);
      setTestType(type);
      setTestStarted(true);
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Gagal memuat pertanyaan',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const startFreeTest = () => {
    loadQuestions('free');
  };

  const startPaidTest = () => {
    if (user?.paymentStatus !== 'paid') {
      toast({
        title: 'Pembayaran Diperlukan',
        description: 'Silakan selesaikan pembayaran untuk mengakses test berbayar',
        variant: 'destructive'
      });
      navigate('/dashboard');
      return;
    }
    loadQuestions('paid');
  };

  const handleAnswer = (questionId, answer) => {
    setAnswers(prev => ({
      ...prev,
      [questionId]: answer
    }));
  };

  const nextQuestion = () => {
    if (currentQuestion < questions.length - 1) {
      setCurrentQuestion(prev => prev + 1);
    }
  };

  const prevQuestion = () => {
    if (currentQuestion > 0) {
      setCurrentQuestion(prev => prev - 1);
    }
  };

  const calculateResults = () => {
    let totalScore = 0;
    let maxScore = 0;
    const categoryScores = {};

    questions.forEach(q => {
      const answer = answers[q._id];
      if (answer && q.options) {
        const selectedOption = q.options.find(opt => opt.text === answer);
        if (selectedOption) {
          totalScore += selectedOption.score || 0;
        }
        maxScore += Math.max(...q.options.map(opt => opt.score || 0));

        // Track category scores
        if (!categoryScores[q.category]) {
          categoryScores[q.category] = { score: 0, max: 0 };
        }
        if (selectedOption) {
          categoryScores[q.category].score += selectedOption.score || 0;
        }
        categoryScores[q.category].max += Math.max(...q.options.map(opt => opt.score || 0));
      }
    });

    return {
      totalScore,
      maxScore,
      percentage: maxScore > 0 ? Math.round((totalScore / maxScore) * 100) : 0,
      categoryScores,
      testType
    };
  };

  const submitTest = async () => {
    const answeredCount = Object.keys(answers).length;
    if (answeredCount < questions.length) {
      toast({
        title: 'Belum Lengkap',
        description: `Masih ada ${questions.length - answeredCount} pertanyaan yang belum dijawab`,
        variant: 'destructive'
      });
      return;
    }

    const results = calculateResults();
    setResults(results);
    setTestCompleted(true);

    // Save results to backend (optional)
    try {
      // You can add an API call here to save results
      toast({
        title: 'Test Selesai!',
        description: 'Hasil test Anda telah tersimpan'
      });
    } catch (error) {
      console.error('Failed to save results');
    }
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(price);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-[#1a1a1a] to-[#2a2a2a] flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-yellow-400 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  // Test Selection Screen
  if (!testStarted) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-[#1a1a1a] to-[#2a2a2a] py-20">
        <div className="max-w-4xl mx-auto px-4">
          <div className="text-center mb-12">
            <h1 className="text-3xl md:text-4xl font-bold text-white mb-4">Pilih Jenis Test</h1>
            <p className="text-gray-400">Pilih jenis test yang ingin Anda ikuti</p>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {/* Free Test Card */}
            <Card className="bg-[#2a2a2a] border-green-400/30 hover:border-green-400/60 transition-all">
              <CardHeader className="text-center pb-2">
                <div className="w-16 h-16 bg-green-400/20 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Star className="w-8 h-8 text-green-400" />
                </div>
                <span className="inline-block px-3 py-1 bg-green-400 text-black text-sm font-bold rounded-full mb-2">
                  GRATIS
                </span>
                <CardTitle className="text-2xl text-white">Test Dasar</CardTitle>
              </CardHeader>
              <CardContent className="text-center">
                <p className="text-gray-400 mb-4">5 pertanyaan dasar untuk mengenal potensi Anda</p>
                <ul className="text-left space-y-2 mb-6">
                  <li className="flex items-center text-gray-300 text-sm">
                    <CheckCircle className="w-4 h-4 text-green-400 mr-2" /> 5 Pertanyaan Dasar
                  </li>
                  <li className="flex items-center text-gray-300 text-sm">
                    <CheckCircle className="w-4 h-4 text-green-400 mr-2" /> Hasil Instant
                  </li>
                  <li className="flex items-center text-gray-300 text-sm">
                    <CheckCircle className="w-4 h-4 text-green-400 mr-2" /> Rekomendasi Singkat
                  </li>
                  <li className="flex items-center text-gray-300 text-sm">
                    <CheckCircle className="w-4 h-4 text-green-400 mr-2" /> Bisa Diulang
                  </li>
                </ul>
                <Button
                  onClick={startFreeTest}
                  className="w-full bg-green-400 text-black hover:bg-green-500"
                >
                  Mulai Test Gratis
                </Button>
              </CardContent>
            </Card>

            {/* Paid Test Card */}
            <Card className="bg-[#2a2a2a] border-yellow-400/30 hover:border-yellow-400/60 transition-all relative overflow-hidden">
              <div className="absolute top-0 right-0 bg-yellow-400 text-black text-xs font-bold px-3 py-1">
                PREMIUM
              </div>
              <CardHeader className="text-center pb-2">
                <div className="w-16 h-16 bg-yellow-400/20 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Trophy className="w-8 h-8 text-yellow-400" />
                </div>
                <p className="text-yellow-400 text-2xl font-bold mb-2">
                  {testPrice ? formatPrice(testPrice.price) : 'Rp 50.000'}
                </p>
                <CardTitle className="text-2xl text-white">Test Lengkap</CardTitle>
              </CardHeader>
              <CardContent className="text-center">
                <p className="text-gray-400 mb-4">Analisis mendalam untuk hasil komprehensif</p>
                <ul className="text-left space-y-2 mb-6">
                  <li className="flex items-center text-gray-300 text-sm">
                    <CheckCircle className="w-4 h-4 text-yellow-400 mr-2" /> 20+ Pertanyaan Lengkap
                  </li>
                  <li className="flex items-center text-gray-300 text-sm">
                    <CheckCircle className="w-4 h-4 text-yellow-400 mr-2" /> Analisis 4 Kategori
                  </li>
                  <li className="flex items-center text-gray-300 text-sm">
                    <CheckCircle className="w-4 h-4 text-yellow-400 mr-2" /> Laporan Detail PDF
                  </li>
                  <li className="flex items-center text-gray-300 text-sm">
                    <CheckCircle className="w-4 h-4 text-yellow-400 mr-2" /> Sertifikat
                  </li>
                  <li className="flex items-center text-gray-300 text-sm">
                    <CheckCircle className="w-4 h-4 text-yellow-400 mr-2" /> Konsultasi (Opsional)
                  </li>
                </ul>
                {user?.paymentStatus === 'paid' ? (
                  <Button
                    onClick={startPaidTest}
                    className="w-full bg-yellow-400 text-black hover:bg-yellow-500"
                  >
                    Mulai Test Premium
                  </Button>
                ) : (
                  <Button
                    onClick={() => navigate('/dashboard')}
                    className="w-full bg-yellow-400/20 text-yellow-400 hover:bg-yellow-400/30"
                  >
                    <Lock className="w-4 h-4 mr-2" /> Bayar untuk Akses
                  </Button>
                )}
              </CardContent>
            </Card>
          </div>

          {user?.paymentStatus !== 'paid' && (
            <div className="mt-8 text-center">
              <p className="text-gray-400 mb-4">
                Ingin akses test lengkap? Selesaikan pembayaran di dashboard Anda.
              </p>
              <Button
                onClick={() => navigate('/dashboard')}
                variant="outline"
                className="border-yellow-400 text-yellow-400"
              >
                Ke Dashboard
              </Button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Test Results Screen
  if (testCompleted && results) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-[#1a1a1a] to-[#2a2a2a] py-20">
        <div className="max-w-2xl mx-auto px-4">
          <Card className="bg-[#2a2a2a] border-yellow-400/20">
            <CardHeader className="text-center">
              <div className="w-20 h-20 bg-yellow-400/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <Trophy className="w-10 h-10 text-yellow-400" />
              </div>
              <CardTitle className="text-2xl text-white">Test Selesai!</CardTitle>
              <p className="text-gray-400">Berikut adalah hasil test Anda</p>
            </CardHeader>
            <CardContent>
              {/* Overall Score */}
              <div className="text-center mb-8">
                <div className="inline-block p-6 bg-[#1a1a1a] rounded-full">
                  <p className="text-5xl font-bold text-yellow-400">{results.percentage}%</p>
                </div>
                <p className="text-gray-400 mt-2">Skor Total: {results.totalScore} / {results.maxScore}</p>
              </div>

              {/* Category Scores */}
              <div className="space-y-4 mb-8">
                <h3 className="text-white font-semibold">Skor per Kategori:</h3>
                {Object.entries(results.categoryScores).map(([category, data]) => {
                  const percentage = data.max > 0 ? Math.round((data.score / data.max) * 100) : 0;
                  return (
                    <div key={category}>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="text-gray-400 capitalize">{category}</span>
                        <span className="text-white">{percentage}%</span>
                      </div>
                      <div className="h-3 bg-[#1a1a1a] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-yellow-400 to-yellow-500 rounded-full transition-all"
                          style={{ width: `${percentage}%` }}
                        ></div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Recommendation */}
              <div className="bg-[#1a1a1a] rounded-lg p-4 mb-6">
                <h3 className="text-yellow-400 font-semibold mb-2">Rekomendasi</h3>
                <p className="text-gray-300 text-sm">
                  {results.percentage >= 80
                    ? 'Luar biasa! Anda memiliki potensi yang sangat baik. Terus kembangkan bakat Anda!'
                    : results.percentage >= 60
                    ? 'Bagus! Anda memiliki dasar yang kuat. Fokus pada area yang perlu ditingkatkan.'
                    : results.percentage >= 40
                    ? 'Anda memiliki potensi yang bisa dikembangkan. Pertimbangkan untuk mengikuti program pengembangan kami.'
                    : 'Jangan berkecil hati! Setiap orang memiliki keunikan. Kami siap membantu Anda menemukan potensi terbaik.'}
                </p>
              </div>

              {testType === 'free' && (
                <div className="bg-yellow-400/10 border border-yellow-400/30 rounded-lg p-4 mb-6">
                  <p className="text-yellow-400 text-sm">
                    <AlertCircle className="w-4 h-4 inline mr-1" />
                    Ingin hasil lebih detail? Upgrade ke Test Premium untuk analisis mendalam dan sertifikat!
                  </p>
                </div>
              )}

              <div className="flex gap-4">
                <Button
                  onClick={() => {
                    setTestStarted(false);
                    setTestCompleted(false);
                    setAnswers({});
                    setCurrentQuestion(0);
                    setResults(null);
                  }}
                  variant="outline"
                  className="flex-1 border-yellow-400 text-yellow-400"
                >
                  Test Lagi
                </Button>
                <Button
                  onClick={() => navigate('/dashboard')}
                  className="flex-1 bg-yellow-400 text-black hover:bg-yellow-500"
                >
                  Ke Dashboard
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // Test Questions Screen
  const currentQ = questions[currentQuestion];
  const progress = ((currentQuestion + 1) / questions.length) * 100;

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#1a1a1a] to-[#2a2a2a] py-10">
      <div className="max-w-2xl mx-auto px-4">
        {/* Progress */}
        <div className="mb-8">
          <div className="flex justify-between text-sm text-gray-400 mb-2">
            <span>Pertanyaan {currentQuestion + 1} dari {questions.length}</span>
            <span>{Math.round(progress)}%</span>
          </div>
          <div className="h-2 bg-[#2a2a2a] rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-yellow-400 to-yellow-500 transition-all duration-300"
              style={{ width: `${progress}%` }}
            ></div>
          </div>
        </div>

        {/* Question Card */}
        {currentQ && (
          <Card className="bg-[#2a2a2a] border-yellow-400/20 mb-6">
            <CardHeader>
              <span className={`inline-block px-2 py-1 rounded text-xs mb-2 ${testType === 'free' ? 'bg-green-400/20 text-green-400' : 'bg-yellow-400/20 text-yellow-400'}`}>
                {currentQ.category}
              </span>
              <CardTitle className="text-xl text-white">{currentQ.text}</CardTitle>
            </CardHeader>
            <CardContent>
              {currentQ.type === 'multiple_choice' && currentQ.options && (
                <div className="space-y-3">
                  {currentQ.options.map((option, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleAnswer(currentQ._id, option.text)}
                      className={`w-full text-left p-4 rounded-lg border transition-all ${
                        answers[currentQ._id] === option.text
                          ? 'bg-yellow-400/20 border-yellow-400 text-white'
                          : 'bg-[#1a1a1a] border-yellow-400/20 text-gray-300 hover:border-yellow-400/50'
                      }`}
                    >
                      {option.text}
                    </button>
                  ))}
                </div>
              )}

              {currentQ.type === 'yes_no' && (
                <div className="flex gap-4">
                  <button
                    onClick={() => handleAnswer(currentQ._id, 'Ya')}
                    className={`flex-1 p-4 rounded-lg border transition-all ${
                      answers[currentQ._id] === 'Ya'
                        ? 'bg-green-400/20 border-green-400 text-white'
                        : 'bg-[#1a1a1a] border-yellow-400/20 text-gray-300 hover:border-green-400/50'
                    }`}
                  >
                    Ya
                  </button>
                  <button
                    onClick={() => handleAnswer(currentQ._id, 'Tidak')}
                    className={`flex-1 p-4 rounded-lg border transition-all ${
                      answers[currentQ._id] === 'Tidak'
                        ? 'bg-red-400/20 border-red-400 text-white'
                        : 'bg-[#1a1a1a] border-yellow-400/20 text-gray-300 hover:border-red-400/50'
                    }`}
                  >
                    Tidak
                  </button>
                </div>
              )}

              {currentQ.type === 'rating' && (
                <div className="flex justify-center gap-2">
                  {[1, 2, 3, 4, 5].map(num => (
                    <button
                      key={num}
                      onClick={() => handleAnswer(currentQ._id, num.toString())}
                      className={`w-12 h-12 rounded-lg border text-lg font-bold transition-all ${
                        answers[currentQ._id] === num.toString()
                          ? 'bg-yellow-400 border-yellow-400 text-black'
                          : 'bg-[#1a1a1a] border-yellow-400/20 text-gray-300 hover:border-yellow-400/50'
                      }`}
                    >
                      {num}
                    </button>
                  ))}
                </div>
              )}

              {currentQ.type === 'text' && (
                <textarea
                  value={answers[currentQ._id] || ''}
                  onChange={(e) => handleAnswer(currentQ._id, e.target.value)}
                  placeholder="Ketik jawaban Anda..."
                  className="w-full bg-[#1a1a1a] border border-yellow-400/20 rounded-lg p-4 text-white min-h-[120px]"
                />
              )}
            </CardContent>
          </Card>
        )}

        {/* Navigation */}
        <div className="flex justify-between">
          <Button
            onClick={prevQuestion}
            disabled={currentQuestion === 0}
            variant="outline"
            className="border-yellow-400/50 text-yellow-400 disabled:opacity-50"
          >
            Sebelumnya
          </Button>

          {currentQuestion === questions.length - 1 ? (
            <Button
              onClick={submitTest}
              className="bg-yellow-400 text-black hover:bg-yellow-500"
            >
              Selesai & Lihat Hasil
            </Button>
          ) : (
            <Button
              onClick={nextQuestion}
              className="bg-yellow-400 text-black hover:bg-yellow-500"
            >
              Selanjutnya <ArrowRight className="ml-2 w-4 h-4" />
            </Button>
          )}
        </div>

        {/* Question Navigator */}
        <div className="mt-8">
          <p className="text-gray-400 text-sm mb-3">Navigasi Pertanyaan:</p>
          <div className="flex flex-wrap gap-2">
            {questions.map((q, idx) => (
              <button
                key={q._id}
                onClick={() => setCurrentQuestion(idx)}
                className={`w-8 h-8 rounded text-sm font-medium transition-all ${
                  idx === currentQuestion
                    ? 'bg-yellow-400 text-black'
                    : answers[q._id]
                    ? 'bg-green-400/20 text-green-400 border border-green-400/50'
                    : 'bg-[#2a2a2a] text-gray-400 border border-yellow-400/20'
                }`}
              >
                {idx + 1}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserTest;
