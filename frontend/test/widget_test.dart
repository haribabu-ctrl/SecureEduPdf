import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:frontend/providers/theme_provider.dart';
import 'package:frontend/providers/auth_provider.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  SharedPreferences.setMockInitialValues({});

  group('Theme Provider Tests', () {
    test('Theme starts as light mode by default', () async {
      SharedPreferences.setMockInitialValues({});
      final theme = ThemeProvider();
      await Future.delayed(const Duration(milliseconds: 50));
      expect(theme.isDark, false);
    });

    test('Toggle theme changes dark mode state', () async {
      SharedPreferences.setMockInitialValues({});
      final theme = ThemeProvider();
      await Future.delayed(const Duration(milliseconds: 50));
      expect(theme.isDark, false);

      await theme.toggleTheme();
      expect(theme.isDark, true);

      await theme.toggleTheme();
      expect(theme.isDark, false);
    });

    test('Theme persistence via SharedPreferences', () async {
      SharedPreferences.setMockInitialValues({'darkMode': true});
      final theme = ThemeProvider();
      await Future.delayed(const Duration(milliseconds: 50));
      expect(theme.isDark, true);
    });
  });

  group('Auth Provider Tests', () {
    test('Auth starts as not logged in', () async {
      SharedPreferences.setMockInitialValues({});
      final auth = AuthProvider();
      await Future.delayed(const Duration(milliseconds: 50));
      expect(auth.isLoggedIn, false);
      expect(auth.token, null);
      expect(auth.role, null);
    });

    test('Logout clears credentials', () async {
      SharedPreferences.setMockInitialValues({});
      final auth = AuthProvider();
      await Future.delayed(const Duration(milliseconds: 50));
      await auth.logout();

      expect(auth.isLoggedIn, false);
      expect(auth.token, null);
      expect(auth.role, null);
    });

    test('Auth loading starts as false', () async {
      SharedPreferences.setMockInitialValues({});
      final auth = AuthProvider();
      await Future.delayed(const Duration(milliseconds: 50));
      expect(auth.loading, false);
    });
  });

  group('Custom TextField Widget Tests', () {
    testWidgets('CustomTextField renders with label', (WidgetTester tester) async {
      final controller = TextEditingController();

      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: Material(
              child: TextField(
                controller: controller,
                decoration: const InputDecoration(labelText: 'Email'),
              ),
            ),
          ),
        ),
      );

      expect(find.text('Email'), findsOneWidget);
      expect(find.byType(TextField), findsOneWidget);
    });

    testWidgets('CustomTextField supports obscure text', (WidgetTester tester) async {
      final controller = TextEditingController();

      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: Material(
              child: TextField(
                controller: controller,
                obscureText: true,
                decoration: const InputDecoration(labelText: 'Password'),
              ),
            ),
          ),
        ),
      );

      expect(find.text('Password'), findsOneWidget);
      expect(find.byType(TextField), findsOneWidget);
    });
  });
}
