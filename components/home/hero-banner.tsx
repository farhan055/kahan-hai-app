
import Image from 'next/image'
import { Capacitor } from '@capacitor/core'

export function HeroBanner() {
  const isNativeAndroid =
    Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android'

  return (
    <section
      aria-labelledby="home-banner-title"
      className={`relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary to-primary-strong shadow-float ${
        isNativeAndroid
          ? 'min-h-[154px] rounded-[26px] shadow-lg'
          : ''
      }`}
    >
      <div
        className={`relative z-10 max-w-[62%] px-4 py-5 sm:px-7 sm:py-7 lg:px-9 lg:py-9 ${
          isNativeAndroid
            ? 'max-w-[68%] px-5 py-6'
            : ''
        }`}
      >
        <h2
          id="home-banner-title"
          className={`text-xl font-extrabold leading-[1.12] tracking-tight text-primary-foreground sm:text-3xl lg:text-[2.25rem] ${
            isNativeAndroid
              ? 'text-[23px] leading-[1.08]'
              : ''
          }`}
        >
          Smart home
          <br />
          Better life
        </h2>

        <p
          className={`mt-2 text-[13px] leading-relaxed text-primary-foreground/85 sm:mt-3 sm:text-sm lg:text-base ${
            isNativeAndroid
              ? 'mt-2 max-w-[190px] text-[12px] leading-[1.5]'
              : ''
          }`}
        >
          Keep your belongings organized and easy to find
        </p>
      </div>

      <div
        aria-hidden
        className={`pointer-events-none absolute bottom-2 end-2 size-24 overflow-hidden rounded-full bg-background shadow-[0_16px_30px_-10px_rgb(4_22_92/0.5)] ring-4 ring-background/25 sm:bottom-4 sm:end-5 sm:size-32 lg:end-8 lg:size-44 ${
          isNativeAndroid
            ? 'bottom-4 end-4 size-[108px] ring-[5px]'
            : ''
        }`}
      >
        <Image
          src="/images/mascot-square.webp"
          alt=""
          width={520}
          height={520}
          priority
          className="size-full object-cover"
        />
      </div>
    </section>
  )
}
