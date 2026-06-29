export type LoginErrors = {
  email?: string;
  password?: string;
};

const isValidEmail = (value: string) => /^\S+@\S+\.\S+$/.test(value);

export const validateLoginForm = (email: string, password: string) => {
  const errors: LoginErrors = {};
  const trimmedEmail = email.trim();

  if (!trimmedEmail) {
    errors.email = '請輸入電子郵件';
  } else if (!isValidEmail(trimmedEmail)) {
    errors.email = '電子郵件格式不正確';
  }

  if (!password) {
    errors.password = '請輸入密碼';
  } else if (/\s/.test(password)) {
    errors.password = '密碼不得包含空白字元';
  } else if (password.length < 6 || password.length > 18) {
    errors.password = '密碼長度須為 6–18 個字元';
  } else if (!/[A-Z]/.test(password)) {
    errors.password = '密碼須包含至少一個大寫字母';
  } else if (!/[!@#$%^&*]/.test(password)) {
    errors.password = '密碼須包含至少一個特殊字元（!@#$%^&*）';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    values: {
      email: trimmedEmail,
      password,
    },
  };
};
