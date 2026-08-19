import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../models/booking.dart';
import '../services/api_client.dart';

final myBookingsProvider = FutureProvider<List<Booking>>((ref) async {
  final dio = ApiClient().dio;
  final response = await dio.get('/bookings');
  final List data = response.data;
  return data.map((json) => Booking.fromJson(json)).toList();
});
