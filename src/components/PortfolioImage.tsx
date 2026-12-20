import Image, { type ImageProps, type StaticImageData } from 'next/image';
import covers from '@/lib/covers.json';

type Frame = { width: number; height: number; preview: string };
type Props = Omit<ImageProps, 'src' | 'width' | 'height' | 'fill'> & {
  src: string | StaticImageData;
  frame?: Frame;
};

// Only the six cover previews belong on the home page. ProjectDetail
// supplies the gallery frames separately, keeping them in the case route.
export default function PortfolioImage({ src, alt, frame, ...props }: Props) {
  // Static imports carry their own blur and dimensions. This keeps the
  // process tiles independent of the (much larger) case gallery manifest.
  if (typeof src !== 'string') {
    return <Image key={src.src} quality={92} {...props} src={src} alt={alt} placeholder="blur" />;
  }
  const data = frame ?? (covers as Record<string, Frame>)[src];
  if (!data) {
    // New work can still be published before regenerating the preview maps.
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={alt} className={props.className} style={props.style} loading={props.loading} />;
  }
  return (
    <Image key={src} quality={92} {...props} src={src} alt={alt} width={data.width} height={data.height}
      placeholder="blur" blurDataURL={data.preview} />
  );
}
