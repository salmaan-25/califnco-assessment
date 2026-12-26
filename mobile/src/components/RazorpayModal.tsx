import React, { useEffect, useRef } from 'react';
import { ActivityIndicator, Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView, type WebViewMessageEvent, type WebViewProps } from 'react-native-webview';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radius } from '../constants/theme';

export interface RazorpaySuccessPayload {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

interface RazorpayModalProps {
  visible: boolean;
  keyId: string;
  orderId: string;
  amountInPaise: number;
  currency: string;
  prefillName: string;
  prefillEmail: string;
  prefillContact: string;
  onSuccess: (payload: RazorpaySuccessPayload) => void;
  onCancel: (reason?: string) => void;
}

function buildCheckoutHtml(props: Omit<RazorpayModalProps, 'visible' | 'onSuccess' | 'onCancel'>): string {
  const safeName = JSON.stringify(props.prefillName);
  const safeEmail = JSON.stringify(props.prefillEmail);
  const safeContact = JSON.stringify(props.prefillContact);

  return `<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <script src="https://checkout.razorpay.com/v1/checkout.js"></script>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, sans-serif;
      display: flex;
      align-items: center;
      justify-content: center;
      height: 100vh;
      margin: 0;
      background: #F8FAFC;
      color: #0F172A;
      text-align: center;
    }
    .msg { font-size: 14px; color: #475569; margin-top: 8px; }
  </style>
</head>
<body>
  <div>
    <h3>Opening Razorpay Test Checkout...</h3>
    <p class="msg">Do not press back while payment is initializing.</p>
  </div>
  <script>
    var options = {
      key: ${JSON.stringify(props.keyId)},
      amount: ${props.amountInPaise},
      currency: ${JSON.stringify(props.currency)},
      name: "Califnco Water Solutions",
      description: "Test Mode Checkout",
      order_id: ${JSON.stringify(props.orderId)},
      prefill: {
        name: ${safeName},
        email: ${safeEmail},
        contact: ${safeContact}
      },
      theme: { color: "#0284C7" },
      redirect: false,
      retry: { enabled: false },
      handler: function (response) {
        if (window.__clfHandled) return;
        window.__clfHandled = true;
        window.ReactNativeWebView.postMessage(JSON.stringify({
          type: "SUCCESS",
          payload: response
        }));
      },
      modal: {
        escape: true,
        confirm_close: false,
        ondismiss: function () {
          if (window.__clfHandled) return;
          window.ReactNativeWebView.postMessage(JSON.stringify({
            type: "CANCEL",
            reason: "Payment window closed by user."
          }));
        }
      }
    };
    var rzp = new Razorpay(options);
    rzp.on('payment.failed', function (response) {
      if (window.__clfHandled) return;
      window.ReactNativeWebView.postMessage(JSON.stringify({
        type: "FAILED",
        reason: (response.error && response.error.description) || "Payment failed."
      }));
    });
    rzp.open();
  </script>
</body>
</html>`;
}

export function RazorpayModal({
  visible,
  onSuccess,
  onCancel,
  ...checkoutProps
}: RazorpayModalProps) {
  const handledRef = useRef(false);

  useEffect(() => {
    if (visible) {
      handledRef.current = false;
    }
  }, [visible, checkoutProps.orderId]);

  const handleMessage = (event: WebViewMessageEvent) => {
    if (handledRef.current) return;
    try {
      const msg = JSON.parse(event.nativeEvent.data) as {
        type: 'SUCCESS' | 'CANCEL' | 'FAILED';
        payload?: RazorpaySuccessPayload;
        reason?: string;
      };
      if (msg.type === 'SUCCESS' && msg.payload) {
        handledRef.current = true;
        onSuccess(msg.payload);
      } else {
        handledRef.current = true;
        onCancel(msg.reason ?? 'Payment cancelled.');
      }
    } catch {
      handledRef.current = true;
      onCancel('Unexpected checkout response.');
    }
  };

  const baseUrl =
    (process.env.EXPO_PUBLIC_API_BASE_URL ?? '').replace(/\/$/, '') ||
    'https://checkout.razorpay.com';

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={() => onCancel('Payment cancelled.')}>
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Razorpay Test Payment</Text>
          <TouchableOpacity onPress={() => onCancel('Payment cancelled.')} style={styles.closeBtn}>
            <Ionicons name="close" size={22} color={Colors.text} />
          </TouchableOpacity>
        </View>
        {visible &&
          React.createElement(WebView as unknown as React.ComponentType<WebViewProps>, {
            originWhitelist: ['https://*', 'http://*'],
            source: { html: buildCheckoutHtml(checkoutProps), baseUrl },
            onMessage: handleMessage,
            onShouldStartLoadWithRequest: (req: { url: string }) => {
              // Keep standard http(s) inside WebView; ignore deep-link intent/upi probes
              // that cause Android WebView "Something went wrong" overlays after success.
              return req.url.startsWith('https://') || req.url.startsWith('http://') || req.url === 'about:blank';
            },
            setSupportMultipleWindows: false,
            javaScriptCanOpenWindowsAutomatically: false,
            javaScriptEnabled: true,
            domStorageEnabled: true,
            mixedContentMode: 'always',
            startInLoadingState: true,
            renderLoading: () => (
              <View style={styles.loader}>
                <ActivityIndicator size="large" color={Colors.primary} />
              </View>
            ),
          })}
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.surface },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  title: { fontSize: 16, fontWeight: '700', color: Colors.text },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: Radius.full,
    backgroundColor: Colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loader: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.background,
  },
});
