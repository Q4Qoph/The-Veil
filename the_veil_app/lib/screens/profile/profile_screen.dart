import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/theme/app_theme.dart';
import '../../data/providers/auth_provider.dart';
import '../../widgets/loading_widget.dart';

class ProfileScreen extends ConsumerWidget {
  const ProfileScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final authState = ref.watch(authProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Member Profile'),
        leading: BackButton(
          onPressed: () => context.canPop() ? context.pop() : context.go('/'),
        ),
        actions: [
          IconButton(
            icon: const Icon(Icons.logout),
            onPressed: () async {
              await ref.read(authProvider.notifier).logout();
              if (context.mounted) {
                context.go('/login');
              }
            },
          ),
        ],
      ),
      body: authState.isLoading
          ? const LoadingWidget()
          : SingleChildScrollView(
              padding: const EdgeInsets.all(20),
              child: Column(
                children: [
                  CircleAvatar(
                    radius: 46,
                    backgroundColor: AppTheme.primaryGold,
                    child: Text(
                      (authState.user?.email.isNotEmpty == true)
                          ? authState.user!.email[0].toUpperCase()
                          : 'V',
                      style: const TextStyle(
                        fontSize: 36,
                        fontWeight: FontWeight.bold,
                        color: Colors.black,
                      ),
                    ),
                  ),
                  const SizedBox(height: 16),
                  Text(
                    authState.user?.email ?? 'Member',
                    style: const TextStyle(
                      fontSize: 18,
                      fontWeight: FontWeight.w600,
                      color: AppTheme.textPrimary,
                    ),
                  ),
                  const SizedBox(height: 6),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
                    decoration: BoxDecoration(
                      color: AppTheme.primaryGold.withOpacity(0.15),
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(color: AppTheme.primaryGold.withOpacity(0.4)),
                    ),
                    child: Text(
                      'TIER: ${(authState.user?.tier ?? 'SILVER').toUpperCase()}',
                      style: const TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.bold,
                        letterSpacing: 1.1,
                        color: AppTheme.primaryGold,
                      ),
                    ),
                  ),
                  const Divider(height: 40, color: Colors.white12),
                  ListTile(
                    leading: const Icon(Icons.verified_user_outlined, color: AppTheme.primaryGold),
                    title: const Text('KYC Verification'),
                    subtitle: const Text('Government ID & Liveness Check'),
                    trailing: const Icon(Icons.chevron_right),
                    onTap: () => context.go('/kyc'),
                  ),
                  ListTile(
                    leading: const Icon(Icons.bookmark_outline, color: AppTheme.primaryGold),
                    title: const Text('My Reservations'),
                    subtitle: const Text('Stays and scheduled experiences'),
                    trailing: const Icon(Icons.chevron_right),
                    onTap: () => context.push('/my-bookings'),
                  ),
                  if (authState.user?.isAdmin == true)
                    ListTile(
                      leading: const Icon(Icons.admin_panel_settings_outlined, color: AppTheme.primaryGold),
                      title: const Text('Admin Operations'),
                      subtitle: const Text('KYC reviews & platform monitoring'),
                      trailing: const Icon(Icons.chevron_right),
                      onTap: () => context.go('/admin'),
                    ),
                ],
              ),
            ),
    );
  }
}