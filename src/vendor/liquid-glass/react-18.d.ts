// Liquid Glass UI is written for React 19, where <style href precedence> is a
// known pair of props. React 18 passes them through as plain attributes; this
// only tells its types so, and lets the vendored files stay as they came.
import 'react';

declare module 'react' {
  interface StyleHTMLAttributes<T> {
    href?: string;
    precedence?: string;
  }
}
