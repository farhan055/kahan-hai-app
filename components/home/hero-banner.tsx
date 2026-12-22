import Image from 'next/image'

export function HeroBanner() {
  return (
    <section
      aria-labelledby="home-banner-title"
      className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary to-primary-strong shadow-float"
    >
      <div className="relative z-10 max-w-[62%] px-4 py-5 sm:px-7 sm:py-7 lg:px-9 lg:py-9">
        <h2
          id="home-banner-title"
          className="text-xl font-extrabold leading-[1.12] tracking-tight text-primary-foreground sm:text-3xl lg:text-[2.25rem]"
        >
          Smart home
          <br />
          Better life
        </h2>
        <p className="mt-2 text-[13px] leading-relaxed text-primary-foreground/85 sm:mt-3 sm:text-sm lg:text-base">
          Keep your belongings organized and easy to find
        </p>
      </div>

      <div
        aria-hidden
        className="pointer-events-none absolute bottom-2 right-2 size-24 overflow-hidden rounded-full bg-background shadow-[0_16px_30px_-10px_rgb(4_22_92/0.5)] ring-4 ring-background/25 sm:bottom-4 sm:right-5 sm:size-32 lg:right-8 lg:size-44"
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
