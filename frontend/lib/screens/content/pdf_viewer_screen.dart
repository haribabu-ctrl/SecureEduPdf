import 'dart:js' as js;
import 'dart:ui_web' as ui_web;
import 'package:flutter/material.dart';
import 'package:flutter/foundation.dart';
import 'package:go_router/go_router.dart';
import '../../core/services/api_service.dart';

class PdfViewerScreen extends StatefulWidget {
  final String? pdfUrl;
  final String? title;

  const PdfViewerScreen({super.key, this.pdfUrl, this.title});

  @override
  State<PdfViewerScreen> createState() => _PdfViewerScreenState();
}

class _PdfViewerScreenState extends State<PdfViewerScreen> {
  bool _isLoading = true;
  late final String _viewId;

  @override
  void initState() {
    super.initState();
    _registerIframe();
    if (kIsWeb) _setupProtections();
    Future.delayed(const Duration(seconds: 2), () {
      if (mounted) setState(() => _isLoading = false);
    });
  }

  void _registerIframe() {
    final url = widget.pdfUrl ?? '';
    final fullUrl = url.startsWith('http') ? url : '${ApiService.serverUrl}$url';
    _viewId = 'pdf-viewer-${DateTime.now().millisecondsSinceEpoch}';

    // ignore: undefined_prefixed_identifier
    ui_web.platformViewRegistry.registerViewFactory(_viewId, (int viewId) {
      final iframe = js.context.callMethod('eval', ['''
        (function() {
          var iframe = document.createElement('iframe');
          iframe.src = '${fullUrl.replaceAll("'", "\\'")}';
          iframe.style.width = '100%';
          iframe.style.height = '100%';
          iframe.style.border = 'none';
          iframe.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms allow-popups');
          return iframe;
        })()
      ''']);
      return iframe;
    });
  }

  void _setupProtections() {
    try {
      js.context.callMethod('eval', ['''
        (function() {
          // Disable text selection via CSS
          var style = document.createElement('style');
          style.id = 'edu-protection';
          style.textContent = [
            '* {',
            '  -webkit-user-select: none !important;',
            '  -moz-user-select: none !important;',
            '  -ms-user-select: none !important;',
            '  user-select: none !important;',
            '  -webkit-touch-callout: none !important;',
            '}',
            'iframe { pointer-events: auto !important; }'
          ].join('\\n');
          document.head.appendChild(style);

          // Disable context menu
          document.addEventListener('contextmenu', function(e) {
            e.preventDefault();
            return false;
          }, true);

          // Block keyboard shortcuts
          window.addEventListener('keydown', function(e) {
            var blocked = (
              (e.ctrlKey && ['p','c','s','u','j'].indexOf(e.key.toLowerCase()) !== -1) ||
              (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'i') ||
              (e.key === 'F12') ||
              (e.key === 'PrintScreen')
            );
            if (blocked) {
              e.preventDefault();
              return false;
            }
          }, true);

          // Block print
          window.addEventListener('beforeprint', function(e) {
            e.preventDefault();
          }, true);

          // Clear clipboard on PrintScreen
          window.addEventListener('keyup', function(e) {
            if (e.key === 'PrintScreen') {
              navigator.clipboard.writeText('');
            }
          }, true);
        })();
      ''']);
    } catch (e) {
      debugPrint('[EduProtection] Could not inject: $e');
    }
  }

  void _removeProtections() {
    if (kIsWeb) {
      try {
        js.context.callMethod('eval', ['''
          (function() {
            var el = document.getElementById('edu-protection');
            if (el) el.remove();
          })()
        ''']);
      } catch (_) {}
    }
  }

  @override
  void dispose() {
    _removeProtections();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text(widget.title ?? 'Protected Content'),
        leading: IconButton(
          icon: const Icon(Icons.arrow_back),
          onPressed: () => context.pop(),
        ),
        actions: [
          Container(
            margin: const EdgeInsets.only(right: 8),
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
            decoration: BoxDecoration(
              color: Colors.green.withValues(alpha: 0.1),
              borderRadius: BorderRadius.circular(12),
            ),
            child: const Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(Icons.shield, color: Colors.green, size: 14),
                SizedBox(width: 4),
                Text(
                  'Protected',
                  style: TextStyle(
                    color: Colors.green,
                    fontSize: 12,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
      body: Stack(
        children: [
          if (kIsWeb)
            HtmlElementView(viewType: _viewId)
          else
            _buildMobilePdfView(),

          if (_isLoading)
            Container(
              color: Theme.of(context).scaffoldBackgroundColor,
              child: const Center(
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    CircularProgressIndicator(),
                    SizedBox(height: 16),
                    Text(
                      'Loading protected content...',
                      style: TextStyle(fontSize: 16),
                    ),
                    SizedBox(height: 8),
                    Text(
                      'Content is protected from copying and screenshots',
                      style: TextStyle(fontSize: 13, color: Colors.grey),
                    ),
                  ],
                ),
              ),
            ),
        ],
      ),
    );
  }

  Widget _buildMobilePdfView() {
    return Center(
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Icon(Icons.picture_as_pdf, size: 80, color: Colors.red[300]),
          const SizedBox(height: 20),
          const Text(
            'PDF Viewer',
            style: TextStyle(fontSize: 24, fontWeight: FontWeight.bold),
          ),
          const SizedBox(height: 8),
          Text(
            'Content is protected',
            style: TextStyle(color: Colors.grey[600]),
          ),
          const SizedBox(height: 20),
          const Padding(
            padding: EdgeInsets.symmetric(horizontal: 40),
            child: Text(
              'This content is protected from copying, printing, and screenshots.',
              textAlign: TextAlign.center,
              style: TextStyle(color: Colors.grey),
            ),
          ),
        ],
      ),
    );
  }
}
