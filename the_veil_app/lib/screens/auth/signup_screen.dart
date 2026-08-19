import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:fluttertoast/fluttertoast.dart';
import '../../data/providers/auth_provider.dart';
import '../../widgets/loading_widget.dart';

class SignupScreen extends ConsumerStatefulWidget {
  const SignupScreen({super.key});

  @override
  ConsumerState<SignupScreen> createState() => _SignupScreenState();
}

class _SignupScreenState extends ConsumerState<SignupScreen> {
  final _formKey = GlobalKey<FormState>();
  final _phoneController = TextEditingController();
  final _emailController = TextEditingController();
  final _passwordController = TextEditingController();
  final _inviteController = TextEditingController();

  @override
  void dispose() {
    _phoneController.dispose();
    _emailController.dispose();
    _passwordController.dispose();
    _inviteController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final authState = ref.watch(authProvider);

    return Scaffold(
      appBar: AppBar(title: const Text('Sign Up')),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(24.0),
        child: Form(
          key: _formKey,
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              TextFormField(
                controller: _phoneController,
                decoration: const InputDecoration(labelText: 'Phone (e.g., 2547XXXXXXXX)'),
                validator: (v) => (v != null && v.length >= 10) ? null : 'Invalid phone',
              ),
              const SizedBox(height: 16),
              TextFormField(
                controller: _emailController,
                decoration: const InputDecoration(labelText: 'Email'),
                validator: (v) => (v != null && v.contains('@')) ? null : 'Invalid email',
              ),
              const SizedBox(height: 16),
              TextFormField(
                controller: _passwordController,
                obscureText: true,
                decoration: const InputDecoration(labelText: 'Password'),
                validator: (v) => (v != null && v.length >= 6) ? null : 'Min 6 chars',
              ),
              const SizedBox(height: 16),
              TextFormField(
                controller: _inviteController,
                decoration: const InputDecoration(labelText: 'Invite Code'),
                validator: (v) => (v != null && v.isNotEmpty) ? null : 'Invite code required',
              ),
              const SizedBox(height: 24),
              if (authState.isLoading)
                const LoadingWidget()
              else
                ElevatedButton(
                  onPressed: () async {
                    if (_formKey.currentState!.validate()) {
                      await ref.read(authProvider.notifier).register(
                        _phoneController.text,
                        _emailController.text,
                        _passwordController.text,
                        _inviteController.text,
                      );
                      final updatedState = ref.read(authProvider);
                      if (updatedState.error != null) {
                        Fluttertoast.showToast(msg: updatedState.error!);
                      } else if (updatedState.isAuthenticated && context.mounted) {
                        context.go('/');
                      }
                    }
                  },
                  child: const Text('Sign Up'),
                ),
              TextButton(
                onPressed: () => context.go('/login'),
                child: const Text('Already have an account? Login'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}