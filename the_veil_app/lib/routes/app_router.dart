import 'package:go_router/go_router.dart';
import '../screens/auth/login_screen.dart';
import '../screens/auth/signup_screen.dart';
import '../screens/home/home_screen.dart';
import '../screens/home/property_detail_screen.dart';
import '../screens/booking/booking_screen.dart';
import '../screens/booking/booking_list_screen.dart';
import '../screens/booking/payment_screen.dart';
import '../screens/profile/profile_screen.dart';
import '../screens/profile/kyc_upload_screen.dart';
import '../screens/addons/addon_list_screen.dart';
import '../screens/addons/addon_order_screen.dart';
import '../screens/admin/admin_dashboard_screen.dart';

final appRouter = GoRouter(
  initialLocation: '/',
  redirect: (context, state) {
    return null;
  },
  routes: [
    GoRoute(
      path: '/',
      builder: (context, state) => const HomeScreen(),
    ),
    GoRoute(
      path: '/login',
      builder: (context, state) => const LoginScreen(),
    ),
    GoRoute(
      path: '/signup',
      builder: (context, state) => const SignupScreen(),
    ),
    GoRoute(
      path: '/property/:id',
      builder: (context, state) {
        final id = state.pathParameters['id']!;
        return PropertyDetailScreen(propertyId: id);
      },
    ),
    GoRoute(
      path: '/booking',
      builder: (context, state) => const BookingScreen(),
    ),
    GoRoute(
      path: '/my-bookings',
      builder: (context, state) => const BookingListScreen(),
    ),
    GoRoute(
      path: '/payment',
      builder: (context, state) => const PaymentScreen(),
    ),
    GoRoute(
      path: '/profile',
      builder: (context, state) => const ProfileScreen(),
    ),
    GoRoute(
      path: '/kyc',
      builder: (context, state) => const KycUploadScreen(),
    ),
    GoRoute(
      path: '/addons',
      builder: (context, state) => const AddonListScreen(),
    ),
    GoRoute(
      path: '/addon-order',
      builder: (context, state) => const AddonOrderScreen(),
    ),
    GoRoute(
      path: '/admin',
      builder: (context, state) => const AdminDashboardScreen(),
    ),
  ],
);