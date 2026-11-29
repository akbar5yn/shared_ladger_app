// State bersama untuk membuka modal transfer dari komponen mana pun
// (nav, kartu akun, drawer) tanpa perlu ref ke instance komponen.
export const useTransferModal = () => {
  const isOpen = useState<boolean>('transferModal_isOpen', () => false)

  const open = () => {
    isOpen.value = true
  }

  const close = () => {
    isOpen.value = false
  }

  return { isOpen, open, close }
}
