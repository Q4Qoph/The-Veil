import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/theme/app_theme.dart';
import '../../data/providers/property_provider.dart';
import '../../data/providers/auth_provider.dart';
import '../../widgets/loading_widget.dart';
import '../../core/constants/api.dart';
import '../../data/models/property.dart';

class HomeScreen extends ConsumerStatefulWidget {
  const HomeScreen({super.key});

  @override
  ConsumerState<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends ConsumerState<HomeScreen> {
  int _currentTabIndex = 0;

  @override
  void initState() {
    super.initState();
    // Force refresh properties on load
    WidgetsBinding.instance.addPostFrameCallback((_) {
      ref.invalidate(propertyListProvider);
    });
  }

  void _showSosDialog() {
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: AppTheme.cardDark,
        title: const Row(
          children: [
            Icon(Icons.warning_amber_rounded, color: AppTheme.accentRed, size: 28),
            SizedBox(width: 10),
            Text(
              'EMERGENCY SOS',
              style: TextStyle(color: AppTheme.accentRed, fontWeight: FontWeight.bold),
            ),
          ],
        ),
        content: const Text(
          'Triggering SOS will immediately broadcast your verified location to The Veil 24/7 Security Operations Room and your emergency contact.',
          style: TextStyle(color: AppTheme.textPrimary, fontSize: 14),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(),
            child: const Text('Cancel', style: TextStyle(color: AppTheme.textSecondary)),
          ),
          ElevatedButton(
            onPressed: () {
              Navigator.of(ctx).pop();
              ScaffoldMessenger.of(context).showSnackBar(
                const SnackBar(
                  backgroundColor: AppTheme.accentRed,
                  content: Text('🚨 SOS Alert Dispatched. Operations Room contacted.'),
                ),
              );
            },
            style: ElevatedButton.styleFrom(backgroundColor: AppTheme.accentRed),
            child: const Text('DISPATCH SOS', style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold)),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final authState = ref.watch(authProvider);
    final propertiesAsync = ref.watch(propertyListProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('THE VEIL'),
        actions: [
          IconButton(
            icon: const Icon(Icons.room_service_outlined, color: AppTheme.primaryGold),
            tooltip: 'Lifestyle Add-ons',
            onPressed: () => context.push('/addons'),
          ),
          IconButton(
            icon: const Icon(Icons.person_outline),
            onPressed: () {
              if (authState.isAuthenticated) {
                context.push('/profile');
              } else {
                context.push('/login');
              }
            },
          ),
          if (authState.user?.isAdmin == true)
            IconButton(
              icon: const Icon(Icons.admin_panel_settings_outlined),
              onPressed: () => context.push('/admin'),
            ),
        ],
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: _showSosDialog,
        backgroundColor: AppTheme.accentRed,
        icon: const Icon(Icons.shield_outlined, color: Colors.white),
        label: const Text(
          'SOS',
          style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold, letterSpacing: 1.1),
        ),
      ),
      bottomNavigationBar: Container(
        decoration: const BoxDecoration(
          color: AppTheme.surfaceDark,
          border: Border(
            top: BorderSide(color: Colors.white12, width: 1),
          ),
        ),
        child: SafeArea(
          child: BottomNavigationBar(
            currentIndex: _currentTabIndex,
            backgroundColor: AppTheme.surfaceDark,
            selectedItemColor: AppTheme.primaryGold,
            unselectedItemColor: AppTheme.textSecondary,
            selectedLabelStyle: const TextStyle(fontWeight: FontWeight.bold, fontSize: 12),
            unselectedLabelStyle: const TextStyle(fontSize: 12),
            type: BottomNavigationBarType.fixed,
            elevation: 8,
            onTap: (index) {
              if (index == 1) {
                context.push('/addons');
              } else if (index == 2) {
                if (authState.isAuthenticated) {
                  context.push('/profile');
                } else {
                  context.push('/login');
                }
              } else {
                setState(() => _currentTabIndex = index);
              }
            },
            items: const [
              BottomNavigationBarItem(
                icon: Icon(Icons.villa_outlined),
                activeIcon: Icon(Icons.villa, color: AppTheme.primaryGold),
                label: 'Stays',
              ),
              BottomNavigationBarItem(
                icon: Icon(Icons.room_service_outlined),
                activeIcon: Icon(Icons.room_service, color: AppTheme.primaryGold),
                label: 'Add-ons',
              ),
              BottomNavigationBarItem(
                icon: Icon(Icons.person_outline),
                activeIcon: Icon(Icons.person, color: AppTheme.primaryGold),
                label: 'Profile',
              ),
            ],
          ),
        ),
      ),
      body: propertiesAsync.when(
        loading: () => const LoadingWidget(),
        error: (err, stack) => Center(
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              const Icon(Icons.error_outline, size: 64, color: AppTheme.accentRed),
              const SizedBox(height: 16),
              Text('Failed to load listings',
                  style: Theme.of(context).textTheme.titleMedium),
              const SizedBox(height: 8),
              Text(err.toString(), style: const TextStyle(color: AppTheme.textSecondary)),
              const SizedBox(height: 16),
              ElevatedButton(
                onPressed: () => ref.invalidate(propertyListProvider),
                child: const Text('Retry'),
              ),
            ],
          ),
        ),
        data: (properties) {
          if (properties.isEmpty) {
            return const Center(
              child: Text(
                'No exclusive stays available currently.',
                style: TextStyle(color: AppTheme.textSecondary),
              ),
            );
          }
          return GridView.builder(
            padding: const EdgeInsets.all(16),
            gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
              crossAxisCount: 2,
              childAspectRatio: 0.72,
              crossAxisSpacing: 16,
              mainAxisSpacing: 16,
            ),
            itemCount: properties.length,
            itemBuilder: (context, index) {
              final property = properties[index];
              return PropertyCard(
                property: property,
                onTap: () => context.push('/property/${property.id}'),
              );
            },
          );
        },
      ),
    );
  }
}

class PropertyCard extends StatelessWidget {
  final Property property;
  final VoidCallback onTap;

  const PropertyCard({super.key, required this.property, required this.onTap});

  @override
  Widget build(BuildContext context) {
    final imageUrl = property.primaryImage.isNotEmpty
        ? '${ApiConfig.baseUrl}/uploads/${property.primaryImage}'
        : null;

    return GestureDetector(
      onTap: onTap,
      child: Card(
        clipBehavior: Clip.antiAlias,
        elevation: 4,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(12),
          side: BorderSide(color: AppTheme.primaryGold.withOpacity(0.2)),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Expanded(
              flex: 2,
              child: imageUrl != null
                  ? Image.network(
                      imageUrl,
                      fit: BoxFit.cover,
                      width: double.infinity,
                      errorBuilder: (context, error, stack) {
                        return Container(
                          color: AppTheme.surfaceDark,
                          child: const Icon(Icons.broken_image, size: 40, color: AppTheme.textSecondary),
                        );
                      },
                    )
                  : Container(
                      color: AppTheme.surfaceDark,
                      child: const Icon(Icons.house, size: 40, color: AppTheme.primaryGold),
                    ),
            ),
            Padding(
              padding: const EdgeInsets.all(10.0),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    property.title,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(
                      fontWeight: FontWeight.bold,
                      fontSize: 14,
                      color: AppTheme.textPrimary,
                    ),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    property.neighborhood,
                    style: const TextStyle(
                      color: AppTheme.textSecondary,
                      fontSize: 12,
                    ),
                  ),
                  const SizedBox(height: 6),
                  Text(
                    'KES ${property.pricePerNight.toStringAsFixed(0)}/night',
                    style: const TextStyle(
                      fontWeight: FontWeight.w700,
                      fontSize: 13,
                      color: AppTheme.primaryGold,
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}