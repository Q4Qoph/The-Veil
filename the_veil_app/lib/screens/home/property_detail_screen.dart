import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/theme/app_theme.dart';
import '../../data/providers/property_provider.dart';
import '../../data/providers/auth_provider.dart';
import '../../widgets/loading_widget.dart';
import '../../core/constants/api.dart';

class PropertyDetailScreen extends ConsumerStatefulWidget {
  final String propertyId;
  const PropertyDetailScreen({super.key, required this.propertyId});

  @override
  ConsumerState<PropertyDetailScreen> createState() => _PropertyDetailScreenState();
}

class _PropertyDetailScreenState extends ConsumerState<PropertyDetailScreen> {
  @override
  Widget build(BuildContext context) {
    final propertyAsync = ref.watch(propertyDetailProvider(widget.propertyId));
    final authState = ref.watch(authProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Exclusive Stay'),
        leading: BackButton(
          onPressed: () => context.canPop() ? context.pop() : context.go('/'),
        ),
      ),
      body: propertyAsync.when(
        loading: () => const LoadingWidget(),
        error: (err, stack) => Center(
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              const Icon(Icons.error, size: 64, color: AppTheme.accentRed),
              const SizedBox(height: 16),
              Text('Error: $err', style: const TextStyle(color: AppTheme.textSecondary)),
              const SizedBox(height: 16),
              ElevatedButton(
                onPressed: () => ref.invalidate(propertyDetailProvider(widget.propertyId)),
                child: const Text('Retry'),
              ),
            ],
          ),
        ),
        data: (property) {
          final images = property.images;

          return SingleChildScrollView(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                if (images.isNotEmpty)
                  SizedBox(
                    height: 280,
                    width: double.infinity,
                    child: Image.network(
                      '${ApiConfig.baseUrl}/uploads/${images.first.imageUrl}',
                      fit: BoxFit.cover,
                      errorBuilder: (context, error, stack) => Container(
                        color: AppTheme.surfaceDark,
                        child: const Icon(Icons.broken_image, size: 80, color: AppTheme.textSecondary),
                      ),
                    ),
                  )
                else
                  Container(
                    height: 280,
                    width: double.infinity,
                    color: AppTheme.surfaceDark,
                    child: const Icon(Icons.house, size: 80, color: AppTheme.primaryGold),
                  ),

                Padding(
                  padding: const EdgeInsets.all(20),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        property.title,
                        style: const TextStyle(
                          fontSize: 22,
                          fontWeight: FontWeight.bold,
                          color: AppTheme.textPrimary,
                        ),
                      ),
                      const SizedBox(height: 8),
                      Row(
                        children: [
                          const Icon(Icons.location_on_outlined, size: 16, color: AppTheme.primaryGold),
                          const SizedBox(width: 4),
                          Text(property.neighborhood, style: const TextStyle(color: AppTheme.textSecondary)),
                          const Spacer(),
                          const Icon(Icons.star, size: 16, color: AppTheme.primaryGold),
                          const SizedBox(width: 4),
                          const Text('5.0 Vetted', style: TextStyle(fontWeight: FontWeight.bold, color: AppTheme.primaryGold)),
                        ],
                      ),
                      const Divider(height: 36, color: Colors.white12),

                      // Price & highlights
                      Row(
                        children: [
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                const Text('Rate / Night', style: TextStyle(color: AppTheme.textSecondary, fontSize: 12)),
                                const SizedBox(height: 4),
                                Text(
                                  'KES ${property.pricePerNight.toStringAsFixed(0)}',
                                  style: const TextStyle(
                                    fontSize: 18,
                                    fontWeight: FontWeight.bold,
                                    color: AppTheme.primaryGold,
                                  ),
                                ),
                              ],
                            ),
                          ),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                const Text('Max Guests', style: TextStyle(color: AppTheme.textSecondary, fontSize: 12)),
                                const SizedBox(height: 4),
                                Text('${property.maxGuests} Guests',
                                    style: const TextStyle(fontWeight: FontWeight.w600, color: AppTheme.textPrimary)),
                              ],
                            ),
                          ),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                const Text('Bedrooms', style: TextStyle(color: AppTheme.textSecondary, fontSize: 12)),
                                const SizedBox(height: 4),
                                Text('${property.bedrooms} Suites',
                                    style: const TextStyle(fontWeight: FontWeight.w600, color: AppTheme.textPrimary)),
                              ],
                            ),
                          ),
                        ],
                      ),

                      const SizedBox(height: 24),
                      const Text(
                        'About Experience',
                        style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: AppTheme.primaryGold),
                      ),
                      const SizedBox(height: 8),
                      Text(
                        property.description,
                        style: const TextStyle(color: AppTheme.textPrimary, height: 1.4),
                      ),

                      if (property.amenities.isNotEmpty) ...[
                        const SizedBox(height: 24),
                        const Text(
                          'Exclusive Amenities',
                          style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: AppTheme.primaryGold),
                        ),
                        const SizedBox(height: 10),
                        Wrap(
                          spacing: 8,
                          runSpacing: 8,
                          children: property.amenities.map((amenity) {
                            return Chip(
                              label: Text(amenity, style: const TextStyle(fontSize: 12)),
                              backgroundColor: AppTheme.surfaceDark,
                              side: const BorderSide(color: Colors.white12),
                            );
                          }).toList(),
                        ),
                      ],

                      const SizedBox(height: 32),
                      if (authState.isAuthenticated)
                        ElevatedButton(
                          onPressed: () {
                            context.push('/booking', extra: property.id);
                          },
                          style: ElevatedButton.styleFrom(
                            minimumSize: const Size(double.infinity, 50),
                          ),
                          child: const Text('Reserve Stay'),
                        )
                      else
                        ElevatedButton(
                          onPressed: () => context.push('/login'),
                          style: ElevatedButton.styleFrom(
                            minimumSize: const Size(double.infinity, 50),
                          ),
                          child: const Text('Login to Reserve'),
                        ),
                    ],
                  ),
                ),
              ],
            ),
          );
        },
      ),
    );
  }
}