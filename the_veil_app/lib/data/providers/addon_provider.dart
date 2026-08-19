import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../models/provider.dart';
import '../services/api_client.dart';

final selectedAddonCategoryProvider = StateProvider<String>((ref) => 'all');

final providerListProvider = FutureProvider<List<ServiceProvider>>((ref) async {
  final category = ref.watch(selectedAddonCategoryProvider);
  final dio = ApiClient().dio;

  final endpoint = category == 'all'
      ? '/addons/providers'
      : '/addons/providers?category=$category';

  final response = await dio.get(endpoint);
  final List data = response.data;
  return data.map((json) => ServiceProvider.fromJson(json)).toList();
});

final myAddonOrdersProvider = FutureProvider<List<AddonOrder>>((ref) async {
  final dio = ApiClient().dio;
  final response = await dio.get('/addons/orders/me');
  final List data = response.data;
  return data.map((json) => AddonOrder.fromJson(json)).toList();
});
