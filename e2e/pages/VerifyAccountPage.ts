import type { Page } from '@playwright/test'

export class VerifyAccountPage {
  constructor(private readonly page: Page) {}

  async visit(path: string): Promise<this> {
    await this.page.goto(path)
    return this
  }

  async fillPassword(password: string): Promise<void> {
    await this.page.getByTestId('verify-account-password').fill(password)
  }

  async fillPasswordConfirmation(confirmation: string): Promise<void> {
    await this.page.getByTestId('verify-account-password-confirmation').fill(confirmation)
  }

  async submit(): Promise<void> {
    await this.page.getByTestId('verify-account-submit').click()
  }
}
