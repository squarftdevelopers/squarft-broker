/** @type {import('tailwindcss').Config} */
module.exports = {
  // NOTE: Update this to include the paths to all files that contain Nativewind classes.
  content: [
    "./App.{js,jsx,ts,tsx}",
    "./app/**/*.{js,jsx,ts,tsx}",
    "./components/**/*.{js,jsx,ts,tsx}",
  ],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      // Logical units. Native text scales the size and line box together.
      fontSize: {
        display: ["26px", "34px"],
        title: ["24px", "32px"],
        section: ["18px", "25px"],
        "body-lg": ["16px", "22px"],
        "body-md": ["15px", "21px"],
        body: ["14px", "20px"],
        secondary: ["13px", "18px"],
        caption: ["12px", "17px"],
        fine: ["11px", "15px"],
        micro: ["10px", "14px"],
        button: ["15px", "20px"],
        label: ["13px", "18px"],
        input: ["15px", "21px"],
        nav: ["12px", "16px"],
      },
      fontFamily: {
        manrope: ["Manrope-Regular"],
        'inter-medium': ['Inter_500Medium'],
        'inter-semibold': ['Inter_600SemiBold'],
        'inter-bold': ['Inter_700Bold'],
        lato: ["Lato-Regular"],
        "lato-regular": ["Lato-Regular"],
        "lato-medium": ["Lato-Regular"],
        "lato-italic": ["Lato-Italic"],
        "lato-light": ["Lato-Light"],
        "lato-semibold": ["Lato-Bold"],
        "lato-bold": ["Lato-Bold"],
        "lato-black": ["Lato-Black"],
        roboto: ["Roboto_400Regular"],
        "roboto-light": ["Roboto_300Light"],
        "roboto-medium": ["Roboto_500Medium"],
        "roboto-bold": ["Roboto_700Bold"],
        // Manrope
        "manrope-extralight": ["Manrope-Regular"], // Using Regular as fallback if ExtraLight not loaded
        "manrope-light": ["Manrope-Regular"],
        "manrope-regular": ["Manrope-Regular"],
        "manrope-medium": ["Manrope-Medium"],
        "manrope-semibold": ["Manrope-SemiBold"],
        "manrope-bold": ["Manrope-Bold"],
        "manrope-extrabold": ["Manrope-ExtraBold"],
      },
    },
  },
  plugins: [],
}