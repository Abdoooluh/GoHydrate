import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  icon?: React.ReactNode;
}

const Button: React.FC<ButtonProps> = ({ 
  children, 
  variant = 'primary', 
  className = '', 
  icon,
  ...props 
}) => {
  const baseStyles = "flex items-center justify-center rounded-full font-bold transition-transform active:scale-95 disabled:opacity-50 disabled:active:scale-100";
  
  const variants = {
    primary: "bg-wear-blue text-white shadow-lg shadow-blue-900/40",
    secondary: "bg-wear-gray text-white border border-gray-700",
    danger: "bg-red-600 text-white",
    ghost: "bg-transparent text-gray-400 hover:text-white"
  };

  const sizeStyles = icon && !children ? "w-12 h-12" : "px-6 py-3 min-w-[100px]";

  return (
    <button 
      className={`${baseStyles} ${variants[variant]} ${sizeStyles} ${className}`}
      {...props}
    >
      {icon && <span className={children ? "mr-2" : ""}>{icon}</span>}
      {children}
    </button>
  );
};

export default Button;