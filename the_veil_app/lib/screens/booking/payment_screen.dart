import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:fluttertoast/fluttertoast.dart';
import 'package:dio/dio.dart';
import '../../core/theme/app_theme.dart';
import '../../data/services/api_client.dart';
import '../../widgets/loading_widget.dart';

class PaymentScreen extends ConsumerStatefulWidget {
  const PaymentScreen({super.key});

  @override
  ConsumerState<PaymentScreen> createState() => _PaymentScreenState();
}

class _PaymentScreenState extends ConsumerState<PaymentScreen> {
  bool _isLoading = false;
  String? _bookingId;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      _createBooking();
    });
  }

  Future<void> _createBooking() async {
    if (!mounted) return;
    setState(() => _isLoading = true);
    try {
      final extra = GoRouterState.of(context).extra as Map?;
      if (extra?['bookingId'] != null) {
        setState(() => _bookingId = extra!['bookingId'].toString());
        return;
      }

      final dio = ApiClient().dio;
      final response = await dio.post('/bookings', data: {
        'propertyId': extra?['propertyId'],
        'checkIn': extra?['checkIn'],
        'checkOut': extra?['checkOut'],
        'guests': extra?['guests'] ?? 1,
      });

      if (mounted) {
        setState(() {
          _bookingId = response.data['id'];
        });
        Fluttertoast.showToast(msg: 'Booking initialized! Ready for payment.');
      }
    } on DioException catch (e) {
      if (mounted) {
        final msg = e.response?.data['message'] ?? 'Failed to initialize booking';
        Fluttertoast.showToast(msg: msg is List ? msg.join(', ') : msg.toString());
      }
    } catch (e) {
      if (mounted) {
        Fluttertoast.showToast(msg: 'Failed to initialize booking: $e');
      }
    } finally {
      if (mounted) {
        setState(() => _isLoading = false);
      }
    }
  }

  Future<void> _payWithMpesa() async {
    if (_bookingId == null) return;

    setState(() => _isLoading = true);
    try {
      final dio = ApiClient().dio;
      await dio.post('/payments/stkpush', data: {
        'bookingId': _bookingId,
      });

      if (mounted) {
        Fluttertoast.showToast(msg: 'M-PESA prompt dispatched to your phone!');
        context.push('/my-bookings');
      }
    } on DioException catch (e) {
      if (mounted) {
        final msg = e.response?.data['message'] ?? 'Payment dispatch failed';
        Fluttertoast.showToast(msg: msg is List ? msg.join(', ') : msg.toString());
      }
    } catch (e) {
      if (mounted) {
        Fluttertoast.showToast(msg: 'Payment failed: $e');
      }
    } finally {
      if (mounted) {
        setState(() => _isLoading = false);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Payment'),
        leading: BackButton(
          onPressed: () => context.canPop() ? context.pop() : context.go('/'),
        ),
      ),
      body: Padding(
        padding: const EdgeInsets.all(24),
        child: Center(
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              const Icon(Icons.payment, size: 80, color: AppTheme.primaryGold),
              const SizedBox(height: 24),
              const Text(
                'Pay with M-PESA',
                style: TextStyle(
                  fontSize: 22,
                  fontWeight: FontWeight.bold,
                  color: AppTheme.primaryGold,
                ),
              ),
              const SizedBox(height: 16),
              const Text(
                'You will receive an STK prompt on your phone to enter your M-PESA PIN.',
                textAlign: TextAlign.center,
                style: TextStyle(fontSize: 16, color: AppTheme.textSecondary),
              ),
              const SizedBox(height: 32),
              if (_isLoading)
                const LoadingWidget()
              else
                ElevatedButton(
                  onPressed: _bookingId != null ? _payWithMpesa : null,
                  style: ElevatedButton.styleFrom(
                    minimumSize: const Size(double.infinity, 50),
                  ),
                  child: const Text('Pay with M-PESA'),
                ),
            ],
          ),
        ),
      ),
    );
  }
}