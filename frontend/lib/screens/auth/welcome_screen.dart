import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:go_router/go_router.dart';

class WelcomeScreen extends StatelessWidget {
  const WelcomeScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return Scaffold(
      body: Container(
        width: double.infinity,
        decoration: BoxDecoration(
          gradient: LinearGradient(
            begin: Alignment.topCenter,
            end: Alignment.bottomCenter,
            colors: isDark
                ? [const Color(0xFF121218), const Color(0xFF1E1E2E)]
                : [
                    const Color(0xFF4F46E5),
                    const Color(0xFF7C3AED),
                    const Color(0xFF6366F1),
                  ],
          ),
        ),
        child: SafeArea(
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              const Spacer(flex: 2),
              // Logo
              Container(
                padding: const EdgeInsets.all(32),
                decoration: BoxDecoration(
                  color: Colors.white.withValues(alpha: 0.15),
                  shape: BoxShape.circle,
                ),
                child: const Icon(
                  Icons.school,
                  size: 80,
                  color: Colors.white,
                ),
              )
                  .animate()
                  .scale(
                    duration: 800.ms,
                    curve: Curves.elasticOut,
                    begin: const Offset(0.5, 0.5),
                  )
                  .then()
                  .shimmer(duration: 1200.ms),

              const SizedBox(height: 32),

              // Title
              const Text(
                'Secure Edu Platform',
                style: TextStyle(
                  fontSize: 34,
                  fontWeight: FontWeight.bold,
                  color: Colors.white,
                  letterSpacing: 1.5,
                ),
              ).animate().fadeIn(delay: 400.ms, duration: 600.ms).slideY(begin: 0.3),

              const SizedBox(height: 12),

              // Subtitle
              Text(
                'Protect. Learn. Succeed.',
                style: TextStyle(
                  fontSize: 18,
                  color: Colors.white.withValues(alpha: 0.85),
                  letterSpacing: 2,
                  fontWeight: FontWeight.w300,
                ),
              ).animate().fadeIn(delay: 600.ms, duration: 600.ms),

              const Spacer(flex: 3),

              // Features Row
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 40),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceEvenly,
                  children: [
                    _buildFeature(
                      Icons.shield,
                      'Protected\nContent',
                      context,
                      delay: 800,
                    ),
                    _buildFeature(
                      Icons.psychology,
                      'AI\nAssistant',
                      context,
                      delay: 900,
                    ),
                    _buildFeature(
                      Icons.lock,
                      'Secure\nPayments',
                      context,
                      delay: 1000,
                    ),
                  ],
                ),
              ),

              const Spacer(flex: 2),

              // Get Started Button
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 40),
                child: SizedBox(
                  width: double.infinity,
                  height: 56,
                  child: ElevatedButton(
                    onPressed: () => context.go('/role'),
                    style: ElevatedButton.styleFrom(
                      backgroundColor: Colors.white,
                      foregroundColor: const Color(0xFF4F46E5),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(16),
                      ),
                      elevation: 8,
                      shadowColor: Colors.black.withValues(alpha: 0.3),
                    ),
                    child: const Text(
                      'Get Started',
                      style: TextStyle(
                        fontSize: 18,
                        fontWeight: FontWeight.bold,
                        letterSpacing: 1,
                      ),
                    ),
                  ),
                )
                    .animate()
                    .fadeIn(delay: 1100.ms, duration: 600.ms)
                    .slideY(begin: 0.5),
              ),

              const SizedBox(height: 16),

              // Login Link
              TextButton(
                onPressed: () => context.go('/login'),
                child: Text(
                  'Already have an account? Sign In',
                  style: TextStyle(
                    color: Colors.white.withValues(alpha: 0.9),
                    fontSize: 15,
                  ),
                ),
              ).animate().fadeIn(delay: 1300.ms, duration: 600.ms),

              const Spacer(flex: 1),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildFeature(IconData icon, String text, BuildContext context,
      {int delay = 0}) {
    return Column(
      children: [
        Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: Colors.white.withValues(alpha: 0.15),
            borderRadius: BorderRadius.circular(16),
          ),
          child: Icon(icon, color: Colors.white, size: 28),
        ),
        const SizedBox(height: 8),
        Text(
          text,
          textAlign: TextAlign.center,
          style: const TextStyle(
            color: Colors.white,
            fontSize: 12,
            fontWeight: FontWeight.w500,
          ),
        ),
      ],
    ).animate().fadeIn(delay: Duration(milliseconds: delay), duration: 400.ms);
  }
}
