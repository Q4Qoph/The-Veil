import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:fluttertoast/fluttertoast.dart';
import '../../core/theme/app_theme.dart';
import '../../data/models/provider.dart';
import '../../data/services/api_client.dart';
import '../../widgets/loading_widget.dart';

class AddonOrderScreen extends ConsumerStatefulWidget {
  const AddonOrderScreen({super.key});

  @override
  ConsumerState<AddonOrderScreen> createState() => _AddonOrderScreenState();
}

class _AddonOrderScreenState extends ConsumerState<AddonOrderScreen> {
  final _formKey = GlobalKey<FormState>();
  final _bookingIdController = TextEditingController();
  final _notesController = TextEditingController();
  DateTime _selectedDate = DateTime.now().add(const Duration(hours: 2));
  TimeOfDay _selectedTime = TimeOfDay.fromDateTime(DateTime.now().add(const Duration(hours: 2)));
  bool _isLoading = false;

  @override
  void dispose() {
    _bookingIdController.dispose();
    _notesController.dispose();
    super.dispose();
  }

  Future<void> _selectDate() async {
    final picked = await showDatePicker(
      context: context,
      initialDate: _selectedDate,
      firstDate: DateTime.now(),
      lastDate: DateTime.now().add(const Duration(days: 90)),
    );
    if (picked != null) {
      setState(() => _selectedDate = picked);
    }
  }

  Future<void> _selectTime() async {
    final picked = await showTimePicker(
      context: context,
      initialTime: _selectedTime,
    );
    if (picked != null) {
      setState(() => _selectedTime = picked);
    }
  }

  Future<void> _submitOrder(String providerId, double rate) async {
    if (!_formKey.currentState!.validate()) return;

    setState(() => _isLoading = true);
    try {
      final scheduledDateTime = DateTime(
        _selectedDate.year,
        _selectedDate.month,
        _selectedDate.day,
        _selectedTime.hour,
        _selectedTime.minute,
      );

      final dio = ApiClient().dio;
      await dio.post('/addons/orders', data: {
        'bookingId': _bookingIdController.text.trim(),
        'providerId': providerId,
        'startTime': scheduledDateTime.toIso8601String(),
        'notes': _notesController.text.trim(),
      });

      if (mounted) {
        Fluttertoast.showToast(msg: 'Service scheduled successfully!');
        context.go('/addons');
      }
    } catch (e) {
      if (mounted) {
        Fluttertoast.showToast(msg: 'Failed to order service: $e');
      }
    } finally {
      if (mounted) {
        setState(() => _isLoading = false);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final extra = GoRouterState.of(context).extra as Map?;
    final ServiceProvider? provider = extra?['provider'] as ServiceProvider?;
    final String providerId = (extra?['providerId'] ?? provider?.id ?? '') as String;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Schedule Service'),
        leading: BackButton(
          onPressed: () => context.canPop() ? context.pop() : context.go('/addons'),
        ),
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(20),
        child: Form(
          key: _formKey,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              if (provider != null) ...[
                Card(
                  child: Padding(
                    padding: const EdgeInsets.all(16),
                    child: Row(
                      children: [
                        const CircleAvatar(
                          radius: 24,
                          backgroundColor: AppTheme.primaryGold,
                          child: Icon(Icons.star, color: Colors.black),
                        ),
                        const SizedBox(width: 14),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                provider.categoryDisplay,
                                style: const TextStyle(
                                  fontSize: 16,
                                  fontWeight: FontWeight.bold,
                                  color: AppTheme.textPrimary,
                                ),
                              ),
                              const SizedBox(height: 4),
                              Text(
                                'KES ${provider.hourlyRate.toStringAsFixed(0)} / hr',
                                style: const TextStyle(
                                  fontSize: 14,
                                  color: AppTheme.primaryGold,
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
                const SizedBox(height: 20),
              ],
              const Text(
                'Linked Stay / Reservation ID',
                style: TextStyle(fontWeight: FontWeight.w600, color: AppTheme.textPrimary),
              ),
              const SizedBox(height: 8),
              TextFormField(
                controller: _bookingIdController,
                decoration: const InputDecoration(
                  hintText: 'Enter your Stay Booking UUID',
                  prefixIcon: Icon(Icons.vpn_key_outlined),
                ),
                validator: (v) => (v != null && v.isNotEmpty) ? null : 'Booking ID is required',
              ),
              const SizedBox(height: 20),
              const Text(
                'Date & Time',
                style: TextStyle(fontWeight: FontWeight.w600, color: AppTheme.textPrimary),
              ),
              const SizedBox(height: 8),
              Row(
                children: [
                  Expanded(
                    child: OutlinedButton.icon(
                      icon: const Icon(Icons.calendar_today, size: 16),
                      label: Text(
                        '${_selectedDate.year}-${_selectedDate.month.toString().padLeft(2, '0')}-${_selectedDate.day.toString().padLeft(2, '0')}',
                      ),
                      onPressed: _selectDate,
                      style: OutlinedButton.styleFrom(
                        padding: const EdgeInsets.symmetric(vertical: 14),
                        side: const BorderSide(color: AppTheme.primaryGold),
                      ),
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: OutlinedButton.icon(
                      icon: const Icon(Icons.access_time, size: 16),
                      label: Text(_selectedTime.format(context)),
                      onPressed: _selectTime,
                      style: OutlinedButton.styleFrom(
                        padding: const EdgeInsets.symmetric(vertical: 14),
                        side: const BorderSide(color: AppTheme.primaryGold),
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 20),
              const Text(
                'Special Requests & Notes',
                style: TextStyle(fontWeight: FontWeight.w600, color: AppTheme.textPrimary),
              ),
              const SizedBox(height: 8),
              TextFormField(
                controller: _notesController,
                maxLines: 3,
                decoration: const InputDecoration(
                  hintText: 'Dietary preferences, pickup location, or private requests...',
                ),
              ),
              const SizedBox(height: 32),
              if (_isLoading)
                const LoadingWidget()
              else
                ElevatedButton(
                  onPressed: () => _submitOrder(providerId, provider?.hourlyRate ?? 0),
                  style: ElevatedButton.styleFrom(
                    minimumSize: const Size(double.infinity, 50),
                  ),
                  child: const Text('Confirm & Schedule'),
                ),
            ],
          ),
        ),
      ),
    );
  }
}