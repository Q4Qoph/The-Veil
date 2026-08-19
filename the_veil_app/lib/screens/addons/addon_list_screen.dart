import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/theme/app_theme.dart';
import '../../data/models/provider.dart';
import '../../data/providers/addon_provider.dart';
import '../../widgets/loading_widget.dart';

class AddonListScreen extends ConsumerWidget {
  const AddonListScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final selectedCategory = ref.watch(selectedAddonCategoryProvider);
    final providersAsync = ref.watch(providerListProvider);

    final categories = [
      {'id': 'all', 'label': 'All Services', 'icon': Icons.apps},
      {'id': 'chef', 'label': 'Resident Chefs', 'icon': Icons.restaurant_menu},
      {'id': 'transport', 'label': 'VIP Chauffeur & Fleet', 'icon': Icons.directions_car},
      {'id': 'companion', 'label': 'Discreet Companions', 'icon': Icons.favorite_border},
      {'id': 'food_bev', 'label': 'Food & Drinks', 'icon': Icons.wine_bar},
    ];

    return Scaffold(
      appBar: AppBar(
        title: const Text('LIFESTYLE ADD-ONS'),
        leading: BackButton(
          onPressed: () => context.canPop() ? context.pop() : context.go('/'),
        ),
      ),
      body: Column(
        children: [
          // Category selector chips
          SizedBox(
            height: 56,
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
              itemCount: categories.length,
              separatorBuilder: (_, __) => const SizedBox(width: 8),
              itemBuilder: (context, index) {
                final cat = categories[index];
                final isSelected = selectedCategory == cat['id'];
                return ChoiceChip(
                  avatar: Icon(
                    cat['icon'] as IconData,
                    size: 16,
                    color: isSelected ? Colors.black : AppTheme.primaryGold,
                  ),
                  label: Text(
                    cat['label'] as String,
                    style: TextStyle(
                      fontSize: 12,
                      fontWeight: isSelected ? FontWeight.bold : FontWeight.normal,
                      color: isSelected ? Colors.black : AppTheme.textPrimary,
                    ),
                  ),
                  selected: isSelected,
                  selectedColor: AppTheme.primaryGold,
                  backgroundColor: AppTheme.surfaceDark,
                  side: BorderSide(
                    color: isSelected ? AppTheme.primaryGold : Colors.white12,
                  ),
                  onSelected: (selected) {
                    if (selected) {
                      ref.read(selectedAddonCategoryProvider.notifier).state = cat['id'] as String;
                    }
                  },
                );
              },
            ),
          ),
          const Divider(height: 1, color: Colors.white12),

          // Provider List
          Expanded(
            child: providersAsync.when(
              loading: () => const LoadingWidget(),
              error: (err, stack) => Center(
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    const Icon(Icons.error_outline, size: 48, color: AppTheme.accentRed),
                    const SizedBox(height: 12),
                    Text(
                      'Failed to load providers',
                      style: Theme.of(context).textTheme.titleMedium,
                    ),
                    const SizedBox(height: 8),
                    Text(
                      err.toString(),
                      style: const TextStyle(color: AppTheme.textSecondary, fontSize: 12),
                    ),
                    const SizedBox(height: 16),
                    ElevatedButton(
                      onPressed: () => ref.invalidate(providerListProvider),
                      child: const Text('Retry'),
                    ),
                  ],
                ),
              ),
              data: (providers) {
                if (providers.isEmpty) {
                  return Center(
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Icon(Icons.person_search_outlined, size: 64, color: AppTheme.textSecondary.withOpacity(0.5)),
                        const SizedBox(height: 16),
                        const Text(
                          'No verified providers found in this category.',
                          style: TextStyle(color: AppTheme.textSecondary),
                        ),
                      ],
                    ),
                  );
                }

                return ListView.separated(
                  padding: const EdgeInsets.all(16),
                  itemCount: providers.length,
                  separatorBuilder: (_, __) => const SizedBox(height: 14),
                  itemBuilder: (context, index) {
                    final provider = providers[index];
                    return ProviderCard(provider: provider);
                  },
                );
              },
            ),
          ),
        ],
      ),
    );
  }
}

class ProviderCard extends StatelessWidget {
  final ServiceProvider provider;

  const ProviderCard({super.key, required this.provider});

  @override
  Widget build(BuildContext context) {
    return Card(
      elevation: 4,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(12),
        side: BorderSide(color: AppTheme.primaryGold.withOpacity(0.2)),
      ),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                CircleAvatar(
                  radius: 26,
                  backgroundColor: AppTheme.surfaceDark,
                  child: Icon(
                    _getCategoryIcon(provider.category),
                    color: AppTheme.primaryGold,
                    size: 26,
                  ),
                ),
                const SizedBox(width: 14),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Flexible(
                            child: Text(
                              provider.categoryDisplay,
                              style: const TextStyle(
                                fontSize: 16,
                                fontWeight: FontWeight.bold,
                                color: AppTheme.textPrimary,
                              ),
                              overflow: TextOverflow.ellipsis,
                            ),
                          ),
                          const SizedBox(width: 6),
                          const Icon(Icons.verified, size: 16, color: AppTheme.primaryGold),
                        ],
                      ),
                      const SizedBox(height: 4),
                      Text(
                        'KES ${provider.hourlyRate.toStringAsFixed(0)} / hr',
                        style: const TextStyle(
                          fontSize: 14,
                          fontWeight: FontWeight.w600,
                          color: AppTheme.primaryGold,
                        ),
                      ),
                    ],
                  ),
                ),
                ElevatedButton(
                  onPressed: () {
                    context.push('/addon-order', extra: {
                      'providerId': provider.id,
                      'provider': provider,
                    });
                  },
                  style: ElevatedButton.styleFrom(
                    padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                  ),
                  child: const Text('Book', style: TextStyle(fontSize: 13)),
                ),
              ],
            ),
            if (provider.bio != null && provider.bio!.isNotEmpty) ...[
              const SizedBox(height: 12),
              Text(
                provider.bio!,
                style: const TextStyle(color: AppTheme.textSecondary, fontSize: 13),
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
              ),
            ],
            if (provider.specialties.isNotEmpty) ...[
              const SizedBox(height: 10),
              Wrap(
                spacing: 6,
                runSpacing: 4,
                children: provider.specialties.map((tag) {
                  return Container(
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                    decoration: BoxDecoration(
                      color: AppTheme.surfaceDark,
                      borderRadius: BorderRadius.circular(6),
                      border: Border.all(color: Colors.white12),
                    ),
                    child: Text(
                      tag,
                      style: const TextStyle(fontSize: 11, color: AppTheme.textSecondary),
                    ),
                  );
                }).toList(),
              ),
            ],
          ],
        ),
      ),
    );
  }

  IconData _getCategoryIcon(String category) {
    switch (category.toLowerCase()) {
      case 'chef':
        return Icons.restaurant;
      case 'transport':
        return Icons.directions_car;
      case 'companion':
        return Icons.person_pin;
      case 'food_bev':
        return Icons.wine_bar;
      default:
        return Icons.star;
    }
  }
}