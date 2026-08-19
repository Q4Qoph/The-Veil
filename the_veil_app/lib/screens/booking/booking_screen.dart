import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:fluttertoast/fluttertoast.dart';
import '../../core/theme/app_theme.dart';

class BookingScreen extends ConsumerStatefulWidget {
  const BookingScreen({super.key});

  @override
  ConsumerState<BookingScreen> createState() => _BookingScreenState();
}

class _BookingScreenState extends ConsumerState<BookingScreen> {
  DateTime? _checkIn;
  DateTime? _checkOut;
  int _guests = 1;

  void _proceedToPayment(String? propertyId) {
    if (propertyId == null) {
      Fluttertoast.showToast(msg: 'No property selected');
      return;
    }
    if (_checkIn == null || _checkOut == null) {
      Fluttertoast.showToast(msg: 'Please select both Check-In and Check-Out dates');
      return;
    }
    if (_checkOut!.isBefore(_checkIn!) || _checkOut!.isAtSameMomentAs(_checkIn!)) {
      Fluttertoast.showToast(msg: 'Check-Out date must be after Check-In date');
      return;
    }

    context.push('/payment', extra: {
      'propertyId': propertyId,
      'checkIn': _checkIn?.toIso8601String(),
      'checkOut': _checkOut?.toIso8601String(),
      'guests': _guests,
    });
  }

  @override
  Widget build(BuildContext context) {
    final propertyId = GoRouterState.of(context).extra as String?;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Reserve Stay'),
        leading: BackButton(
          onPressed: () => context.canPop() ? context.pop() : context.go('/'),
        ),
      ),
      body: Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'Select Stay Dates',
              style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: AppTheme.primaryGold),
            ),
            const SizedBox(height: 12),
            Row(
              children: [
                Expanded(
                  child: InkWell(
                    onTap: () async {
                      final date = await showDatePicker(
                        context: context,
                        firstDate: DateTime.now(),
                        lastDate: DateTime.now().add(const Duration(days: 365)),
                      );
                      if (date != null) {
                        setState(() {
                          _checkIn = date;
                          if (_checkOut != null && _checkOut!.isBefore(date)) {
                            _checkOut = date.add(const Duration(days: 1));
                          }
                        });
                      }
                    },
                    child: Container(
                      padding: const EdgeInsets.all(14),
                      decoration: BoxDecoration(
                        color: AppTheme.surfaceDark,
                        border: Border.all(color: AppTheme.primaryGold.withOpacity(0.3)),
                        borderRadius: BorderRadius.circular(8),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text('CHECK-IN', style: TextStyle(color: AppTheme.textSecondary, fontSize: 11)),
                          const SizedBox(height: 4),
                          Text(
                            _checkIn != null ? '${_checkIn!.toLocal()}'.split(' ')[0] : 'Select Date',
                            style: const TextStyle(fontWeight: FontWeight.w600, color: AppTheme.textPrimary),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: InkWell(
                    onTap: () async {
                      final date = await showDatePicker(
                        context: context,
                        firstDate: _checkIn ?? DateTime.now(),
                        lastDate: DateTime.now().add(const Duration(days: 365)),
                      );
                      if (date != null) setState(() => _checkOut = date);
                    },
                    child: Container(
                      padding: const EdgeInsets.all(14),
                      decoration: BoxDecoration(
                        color: AppTheme.surfaceDark,
                        border: Border.all(color: AppTheme.primaryGold.withOpacity(0.3)),
                        borderRadius: BorderRadius.circular(8),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text('CHECK-OUT', style: TextStyle(color: AppTheme.textSecondary, fontSize: 11)),
                          const SizedBox(height: 4),
                          Text(
                            _checkOut != null ? '${_checkOut!.toLocal()}'.split(' ')[0] : 'Select Date',
                            style: const TextStyle(fontWeight: FontWeight.w600, color: AppTheme.textPrimary),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 28),
            const Text(
              'Number of Guests',
              style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: AppTheme.primaryGold),
            ),
            const SizedBox(height: 12),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
              decoration: BoxDecoration(
                color: AppTheme.surfaceDark,
                borderRadius: BorderRadius.circular(8),
                border: Border.all(color: Colors.white12),
              ),
              child: Row(
                children: [
                  const Icon(Icons.people_outline, color: AppTheme.primaryGold),
                  const SizedBox(width: 12),
                  Text('$_guests Adults (18+)', style: const TextStyle(fontSize: 16, color: AppTheme.textPrimary)),
                  const Spacer(),
                  IconButton(
                    onPressed: () => setState(() {
                      if (_guests > 1) _guests--;
                    }),
                    icon: const Icon(Icons.remove_circle_outline, color: AppTheme.primaryGold),
                  ),
                  IconButton(
                    onPressed: () => setState(() => _guests++),
                    icon: const Icon(Icons.add_circle_outline, color: AppTheme.primaryGold),
                  ),
                ],
              ),
            ),
            const Spacer(),
            ElevatedButton(
              onPressed: () => _proceedToPayment(propertyId),
              style: ElevatedButton.styleFrom(
                minimumSize: const Size(double.infinity, 50),
              ),
              child: const Text('Proceed to Payment'),
            ),
          ],
        ),
      ),
    );
  }
}