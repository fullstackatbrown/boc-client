//`brown` is the alternative to the default green, for a second action beside it
function BOCButton(props: { text: string; onClick: () => void; negative?: boolean; brown?: boolean; grow?: boolean; disabled?: boolean }) {
  const { text, onClick, negative, brown, grow, disabled } = props;
  const [bgColor, hoverColor] = negative ? ["bg-red-600", "hover:bg-red-700"]
    : brown ? ["bg-boc_darkbrown", "hover:bg-boc_medbrown"]
    : ["bg-boc_darkgreen", "hover:bg-green-700"];
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`align-middle px-6 h-12 text-white font-bold disabled:opacity-50 disabled:cursor-not-allowed
      rounded-lg transition ease-in-out duration-300 ${grow ? 'flex-grow' : ''} ` + bgColor + ' ' + hoverColor}
    >
      {text}
    </button>
  );
}
export default BOCButton; // Make sure to export the component
