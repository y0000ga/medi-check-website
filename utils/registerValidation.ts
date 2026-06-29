export type RegisterErrors = {
  name?: string;
  email?: string;
  birthday?: string;
  password?: string;
  confirmPassword?: string;
  terms?: string;
};

const isValidEmail = (value: string) => /^\S+@\S+\.\S+$/.test(value);

export const validateRegisterForm = (params: {
  name: string;
  email: string;
  birthday: string;
  password: string;
  confirmPassword: string;
  agreedToTerms: boolean;
}) => {
  const errors: RegisterErrors = {};
  const name = params.name.trim();
  const email = params.email.trim();

  if (!name) {
    errors.name = '請輸入使用者名稱';
  }

  if (!email) {
    errors.email = '請輸入電子郵件';
  } else if (!isValidEmail(email)) {
    errors.email = '電子郵件格式不正確';
  }

  if (!params.birthday) {
    errors.birthday = '請選擇生日';
  } else if (params.birthday > new Date().toISOString().slice(0, 10)) {
    errors.birthday = '生日不可晚於今日';
  }

  if (!params.password) {
    errors.password = '請輸入密碼';
  } else if (/\s/.test(params.password)) {
    errors.password = '密碼不得包含空白字元';
  } else if (params.password.length < 6 || params.password.length > 18) {
    errors.password = '密碼長度須為 6–18 個字元';
  } else if (!/[A-Z]/.test(params.password)) {
    errors.password = '密碼須包含至少一個大寫字母';
  } else if (!/[!@#$%^&*]/.test(params.password)) {
    errors.password = '密碼須包含至少一個特殊字元（!@#$%^&*）';
  }

  if (!params.agreedToTerms) {
    errors.terms = '請同意服務條款與隱私權政策';
  }

  if (!params.confirmPassword) {
    errors.confirmPassword = '請再次輸入密碼';
  } else if (params.confirmPassword !== params.password) {
    errors.confirmPassword = '兩次密碼輸入不一致';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    values: {
      name,
      email,
      birthday: params.birthday,
      password: params.password,
      confirmPassword: params.confirmPassword,
    },
  };
};
