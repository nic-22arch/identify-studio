import type { ReactNode } from "react";

interface ButtonProps {
  children: ReactNode;
  onClick?: () => void;
}

function Button({ children, onClick }: ButtonProps) {
  return (
    <button 
      className="primary-button"
      onClick={onClick}
    >
      TEST BUTTON - {children}
    </button>
  );
}

export default Button;