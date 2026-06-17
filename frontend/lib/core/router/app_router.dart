import 'package:go_router/go_router.dart';
import '../../screens/splash/splash_screen.dart';
import '../../screens/auth/welcome_screen.dart';
import '../../screens/auth/login_screen.dart';
import '../../screens/auth/signup_screen.dart';
import '../../screens/auth/role_select_screen.dart';
import '../../screens/auth/otp_screen.dart';
import '../../screens/main_shell.dart';
import '../../screens/payment/payment_screen.dart';
import '../../screens/content/pdf_viewer_screen.dart';
import '../../screens/admin/admin_upload_screen.dart';
import '../../screens/admin/admin_dashboard_screen.dart';

final router = GoRouter(
  initialLocation: "/",
  routes: [
    GoRoute(
      path: "/",
      builder: (context, state) => const SplashScreen(),
    ),
    GoRoute(
      path: "/welcome",
      builder: (context, state) => const WelcomeScreen(),
    ),
    GoRoute(
      path: "/role",
      builder: (context, state) => const RoleSelectScreen(),
    ),
    GoRoute(
      path: "/signup",
      builder: (context, state) => SignupScreen(role: state.extra as String),
    ),
    GoRoute(
      path: "/otp",
      builder: (context, state) => OtpScreen(data: state.extra as Map),
    ),
    GoRoute(
      path: "/login",
      builder: (context, state) => const LoginScreen(),
    ),
    GoRoute(
      path: "/home",
      builder: (context, state) => const MainShell(),
    ),
    GoRoute(
      path: "/payment",
      builder: (context, state) => const PaymentScreen(),
    ),
    GoRoute(
      path: "/view-content",
      builder: (context, state) => PdfViewerScreen(
        pdfUrl: state.uri.queryParameters['url'],
        title: state.uri.queryParameters['title'],
      ),
    ),
    GoRoute(
      path: "/admin/upload",
      builder: (context, state) => const AdminUploadScreen(),
    ),
    GoRoute(
      path: "/admin/dashboard",
      builder: (context, state) => const AdminDashboardScreen(),
    ),
  ],
);
