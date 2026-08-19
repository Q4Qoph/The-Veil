import 'package:riverpod/riverpod.dart';
import '../services/api_client.dart';
import '../models/property.dart';

final propertyListProvider = FutureProvider<List<Property>>((ref) async {
  final dio = ApiClient().dio;
  final response = await dio.get('/properties');
  final data = response.data as List;
  return data.map((e) => Property.fromJson(e)).toList();
});

final propertyDetailProvider = FutureProvider.family<Property, String>((ref, id) async {
  final dio = ApiClient().dio;
  final response = await dio.get('/properties/$id');
  return Property.fromJson(response.data);
});