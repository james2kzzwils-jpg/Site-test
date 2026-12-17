import Image, { type ImageProps } from 'next/image';
import covers from '@/lib/covers.json';

type Frame = { width: number; height: number; preview: string };
type Props = Omit<ImageProps, 'src' | 'width' | 'height' | 'fill'> & {
  src: string;
  frame?: Frame;
};

// Only the six cover previews belong on the home page. ProjectDetail
// supplies the gallery frames separately, keeping them in the case route.
export default function PortfolioImage({ src, alt, frame, ...props }: Props) {
  const data = frame ?? (covers as Record<string, Frame>)[src];
  if (!data) {
    // New work can still be published before regenerating the preview maps.
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={alt} className={props.className} style={props.style} loading={props.loading} />;
  }
  return (
    <Image {...props} src={src} alt={alt} width={data.width} height={data.height}
      quality={92}
      placeholder={data.preview as `data:image/${string}`} />
  );
}
