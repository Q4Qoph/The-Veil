import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:image_picker/image_picker.dart';
import 'package:fluttertoast/fluttertoast.dart';
import '../../core/theme/app_theme.dart';
import '../../data/services/api_client.dart';
import '../../widgets/loading_widget.dart';
import 'package:dio/dio.dart';
import 'package:go_router/go_router.dart';

class KycUploadScreen extends ConsumerStatefulWidget {
  const KycUploadScreen({super.key});

  @override
  ConsumerState<KycUploadScreen> createState() => _KycUploadScreenState();
}

class _KycUploadScreenState extends ConsumerState<KycUploadScreen> {
  bool _isLoading = false;
  final ImagePicker _picker = ImagePicker();
  String? _idFrontPath;
  String? _idBackPath;
  String? _selfiePath;

  Future<void> _pickImage(String type) async {
    final source = type == 'selfie' ? ImageSource.camera : ImageSource.gallery;
    final file = await _picker.pickImage(source: source);
    if (file != null) {
      setState(() {
        if (type == 'id_front') {
          _idFrontPath = file.path;
        } else if (type == 'id_back') {
          _idBackPath = file.path;
        } else if (type == 'selfie') {
          _selfiePath = file.path;
        }
      });
    }
  }

  Future<void> _uploadKyc() async {
    if (_idFrontPath == null || _idBackPath == null || _selfiePath == null) {
      Fluttertoast.showToast(msg: 'Please upload all documents (ID Front, Back, and Live Selfie)');
      return;
    }

    setState(() => _isLoading = true);
    try {
      final dio = ApiClient().dio;

      // Upload ID Front
      await dio.post(
        '/profiles/me/kyc/id-front',
        data: FormData.fromMap({
          'file': await MultipartFile.fromFile(_idFrontPath!),
        }),
      );

      // Upload ID Back
      await dio.post(
        '/profiles/me/kyc/id-back',
        data: FormData.fromMap({
          'file': await MultipartFile.fromFile(_idBackPath!),
        }),
      );

      // Upload Selfie
      await dio.post(
        '/profiles/me/kyc/selfie',
        data: FormData.fromMap({
          'file': await MultipartFile.fromFile(_selfiePath!),
        }),
      );

      Fluttertoast.showToast(msg: 'KYC documents uploaded successfully!');
      if (mounted) {
        context.go('/profile');
      }
    } catch (e) {
      Fluttertoast.showToast(msg: 'Upload failed: $e');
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
        title: const Text('KYC Verification'),
        leading: BackButton(
          onPressed: () => context.canPop() ? context.pop() : context.go('/profile'),
        ),
      ),
      body: Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'Identity Verification',
              style: TextStyle(
                fontSize: 18,
                fontWeight: FontWeight.bold,
                color: AppTheme.primaryGold,
              ),
            ),
            const SizedBox(height: 6),
            const Text(
              'To protect platform privacy, all members must undergo one-time government ID and live selfie verification.',
              style: TextStyle(color: AppTheme.textSecondary, fontSize: 13),
            ),
            const SizedBox(height: 24),
            _buildUploadCard('National ID / Passport (Front)', _idFrontPath, 'id_front', Icons.badge_outlined),
            const SizedBox(height: 14),
            _buildUploadCard('National ID / Passport (Back)', _idBackPath, 'id_back', Icons.credit_card_outlined),
            const SizedBox(height: 14),
            _buildUploadCard('Live Liveness Selfie (Camera)', _selfiePath, 'selfie', Icons.camera_front_outlined),
            const Spacer(),
            if (_isLoading)
              const LoadingWidget()
            else
              ElevatedButton(
                onPressed: _uploadKyc,
                style: ElevatedButton.styleFrom(minimumSize: const Size(double.infinity, 50)),
                child: const Text('Submit Verification'),
              ),
          ],
        ),
      ),
    );
  }

  Widget _buildUploadCard(String label, String? path, String type, IconData icon) {
    final bool isUploaded = path != null;
    return Card(
      child: ListTile(
        leading: Icon(icon, color: isUploaded ? Colors.green : AppTheme.primaryGold),
        title: Text(
          label,
          style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w500),
        ),
        subtitle: Text(
          isUploaded ? 'Document attached' : 'Tap camera icon to capture/upload',
          style: TextStyle(
            fontSize: 12,
            color: isUploaded ? Colors.green : AppTheme.textSecondary,
          ),
        ),
        trailing: IconButton(
          icon: Icon(
            type == 'selfie' ? Icons.camera_alt : Icons.upload_file,
            color: AppTheme.primaryGold,
          ),
          onPressed: () => _pickImage(type),
        ),
      ),
    );
  }
}