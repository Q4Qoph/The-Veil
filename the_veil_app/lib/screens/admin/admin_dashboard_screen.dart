import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:fluttertoast/fluttertoast.dart';
import '../../core/theme/app_theme.dart';
import '../../data/services/api_client.dart';
import '../../widgets/loading_widget.dart';

class AdminDashboardScreen extends ConsumerStatefulWidget {
  const AdminDashboardScreen({super.key});

  @override
  ConsumerState<AdminDashboardScreen> createState() => _AdminDashboardScreenState();
}

class _AdminDashboardScreenState extends ConsumerState<AdminDashboardScreen> with SingleTickerProviderStateMixin {
  late TabController _tabController;
  Map<String, dynamic>? _stats;
  List<dynamic> _pendingKyc = [];
  List<dynamic> _pendingProviders = [];
  bool _isLoading = true;

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 3, vsync: this);
    _loadAllAdminData();
  }

  @override
  void dispose() {
    _tabController.dispose();
    super.dispose();
  }

  Future<void> _loadAllAdminData() async {
    setState(() => _isLoading = true);
    try {
      final dio = ApiClient().dio;
      final responses = await Future.wait([
        dio.get('/admin/dashboard'),
        dio.get('/admin/kyc/pending'),
        dio.get('/admin/providers/pending'),
      ]);

      if (mounted) {
        setState(() {
          _stats = responses[0].data;
          _pendingKyc = responses[1].data as List? ?? [];
          _pendingProviders = responses[2].data as List? ?? [];
          _isLoading = false;
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() => _isLoading = false);
      }
    }
  }

  Future<void> _processKyc(String userId, String decision) async {
    try {
      final dio = ApiClient().dio;
      await dio.post('/admin/kyc/process', data: {
        'userId': userId,
        'decision': decision,
      });
      Fluttertoast.showToast(msg: 'KYC marked as $decision');
      _loadAllAdminData();
    } catch (e) {
      Fluttertoast.showToast(msg: 'Failed to process KYC: $e');
    }
  }

  Future<void> _processProvider(String providerId, String decision) async {
    try {
      final dio = ApiClient().dio;
      await dio.post('/admin/providers/process', data: {
        'providerId': providerId,
        'decision': decision,
      });
      Fluttertoast.showToast(msg: 'Provider marked as $decision');
      _loadAllAdminData();
    } catch (e) {
      Fluttertoast.showToast(msg: 'Failed to process provider: $e');
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Operations Console'),
        leading: BackButton(
          onPressed: () => context.canPop() ? context.pop() : context.go('/'),
        ),
        bottom: TabBar(
          controller: _tabController,
          indicatorColor: AppTheme.primaryGold,
          labelColor: AppTheme.primaryGold,
          unselectedLabelColor: AppTheme.textSecondary,
          tabs: [
            const Tab(icon: Icon(Icons.dashboard_outlined), text: 'Overview'),
            Tab(
              icon: const Icon(Icons.badge_outlined),
              text: 'KYC (${_pendingKyc.length})',
            ),
            Tab(
              icon: const Icon(Icons.verified_outlined),
              text: 'Providers (${_pendingProviders.length})',
            ),
          ],
        ),
      ),
      body: _isLoading
          ? const LoadingWidget()
          : TabBarView(
              controller: _tabController,
              children: [
                _buildOverviewTab(),
                _buildKycQueueTab(),
                _buildProvidersQueueTab(),
              ],
            ),
    );
  }

  Widget _buildOverviewTab() {
    return RefreshIndicator(
      onRefresh: _loadAllAdminData,
      child: SingleChildScrollView(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'Platform Metrics',
              style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: AppTheme.primaryGold),
            ),
            const SizedBox(height: 12),
            GridView.count(
              crossAxisCount: 2,
              crossAxisSpacing: 12,
              mainAxisSpacing: 12,
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              children: [
                _buildStatCard('Total Members', _stats?['totalUsers'] ?? 0, Icons.people_outline),
                _buildStatCard('Vetted Stays', _stats?['totalProperties'] ?? 0, Icons.villa_outlined),
                _buildStatCard('Total Bookings', _stats?['totalBookings'] ?? 0, Icons.bookmark_added_outlined),
                _buildStatCard('Pending KYC', _pendingKyc.length, Icons.pending_actions_outlined, isAlert: _pendingKyc.isNotEmpty),
              ],
            ),
            const SizedBox(height: 24),
            const Card(
              child: ListTile(
                leading: Icon(Icons.account_balance_wallet_outlined, color: AppTheme.primaryGold, size: 32),
                title: Text('Revenue & Commission', style: TextStyle(fontWeight: FontWeight.bold)),
                subtitle: Text('M-PESA escrow & automated 15% platform split active'),
                trailing: Icon(Icons.check_circle, color: Colors.green),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildKycQueueTab() {
    if (_pendingKyc.isEmpty) {
      return const Center(
        child: Text('No pending KYC verifications.', style: TextStyle(color: AppTheme.textSecondary)),
      );
    }

    return ListView.separated(
      padding: const EdgeInsets.all(16),
      itemCount: _pendingKyc.length,
      separatorBuilder: (_, __) => const SizedBox(height: 12),
      itemBuilder: (context, index) {
        final item = _pendingKyc[index];
        final user = item['user'] ?? {};
        final userId = user['id'] ?? '';

        return Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  user['email'] ?? 'Member Application',
                  style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: AppTheme.textPrimary),
                ),
                const SizedBox(height: 4),
                Text('Phone: ${user['phone'] ?? 'N/A'}', style: const TextStyle(color: AppTheme.textSecondary, fontSize: 13)),
                Text('Invite Code: ${user['inviteCode'] ?? 'VIP'}', style: const TextStyle(color: AppTheme.textSecondary, fontSize: 13)),
                const Divider(height: 20, color: Colors.white12),
                Row(
                  children: [
                    Expanded(
                      child: OutlinedButton(
                        onPressed: () => _processKyc(userId, 'rejected'),
                        style: OutlinedButton.styleFrom(
                          side: const BorderSide(color: AppTheme.accentRed),
                        ),
                        child: const Text('Reject', style: TextStyle(color: AppTheme.accentRed)),
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: ElevatedButton(
                        onPressed: () => _processKyc(userId, 'approved'),
                        child: const Text('Approve Member'),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  Widget _buildProvidersQueueTab() {
    if (_pendingProviders.isEmpty) {
      return const Center(
        child: Text('No pending provider applications.', style: TextStyle(color: AppTheme.textSecondary)),
      );
    }

    return ListView.separated(
      padding: const EdgeInsets.all(16),
      itemCount: _pendingProviders.length,
      separatorBuilder: (_, __) => const SizedBox(height: 12),
      itemBuilder: (context, index) {
        final provider = _pendingProviders[index];
        final providerId = provider['id'] ?? '';

        return Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  '${provider['category']?.toString().toUpperCase()} Applicant',
                  style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: AppTheme.primaryGold),
                ),
                const SizedBox(height: 4),
                Text('Rate: KES ${provider['hourlyRate']} / hr', style: const TextStyle(color: AppTheme.textPrimary, fontSize: 14)),
                if (provider['bio'] != null) ...[
                  const SizedBox(height: 4),
                  Text('Bio: ${provider['bio']}', style: const TextStyle(color: AppTheme.textSecondary, fontSize: 13)),
                ],
                const Divider(height: 20, color: Colors.white12),
                Row(
                  children: [
                    Expanded(
                      child: OutlinedButton(
                        onPressed: () => _processProvider(providerId, 'rejected'),
                        style: OutlinedButton.styleFrom(
                          side: const BorderSide(color: AppTheme.accentRed),
                        ),
                        child: const Text('Reject', style: TextStyle(color: AppTheme.accentRed)),
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: ElevatedButton(
                        onPressed: () => _processProvider(providerId, 'approved'),
                        child: const Text('Verify & Activate'),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  Widget _buildStatCard(String label, int value, IconData icon, {bool isAlert = false}) {
    return Card(
      elevation: 3,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(10),
        side: BorderSide(color: isAlert ? AppTheme.accentRed : AppTheme.primaryGold.withOpacity(0.2)),
      ),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(icon, size: 28, color: isAlert ? AppTheme.accentRed : AppTheme.primaryGold),
            const SizedBox(height: 8),
            Text(
              value.toString(),
              style: TextStyle(
                fontSize: 22,
                fontWeight: FontWeight.bold,
                color: isAlert ? AppTheme.accentRed : AppTheme.textPrimary,
              ),
            ),
            const SizedBox(height: 4),
            Text(
              label,
              style: const TextStyle(color: AppTheme.textSecondary, fontSize: 12),
              textAlign: TextAlign.center,
            ),
          ],
        ),
      ),
    );
  }
}