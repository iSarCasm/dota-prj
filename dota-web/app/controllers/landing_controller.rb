class LandingController < ApplicationController
  layout "landing"

  def index
    @waitlist_signup = WaitlistSignup.new
    @joined = params[:joined].present?
  end

  def create
    @waitlist_signup = WaitlistSignup.new(waitlist_signup_params)

    unless @waitlist_signup.save
      return render :index, status: :unprocessable_entity unless email_already_joined?

      @waitlist_signup = WaitlistSignup.new
    end

    @joined = true
    respond_to do |format|
      format.turbo_stream { render :create }
      format.html { redirect_to root_path(joined: 1) }
    end
  end

  private

  def waitlist_signup_params
    params.require(:waitlist_signup).permit(:email)
  end

  def email_already_joined?
    email = waitlist_signup_params[:email].to_s.strip.downcase
    WaitlistSignup.exists?(email: email)
  end
end
