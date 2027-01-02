#!/usr/bin/env ruby
# frozen_string_literal: true

require 'xcodeproj'
require 'pathname'

ROOT = Pathname.new(__dir__).join('..').expand_path
project_path = ROOT.join('ios/App/App.xcodeproj')
abort 'missing Xcode project' unless project_path.exist?

project = Xcodeproj::Project.open(project_path.to_s)
app = project.targets.find { |t| t.name == 'App' }
widget = project.targets.find { |t| t.name == 'BookdriftWidget' }
abort 'App target missing' unless app
abort 'BookdriftWidget target missing' unless widget

def source_names(target)
  target.source_build_phase.files_references.map { |ref| File.basename(ref.path.to_s) }
end

app_sources = source_names(app)
widget_sources = source_names(widget)

%w[FocusSessionPlugin.swift FocusActivityAttributes.swift WidgetBridgePlugin.swift BookdriftIntents.swift ShortcutBridgePlugin.swift AppDelegate.swift SceneDelegate.swift].each do |name|
  abort "App target missing #{name}" unless app_sources.include?(name)
end

abort 'Widget target must not compile BookdriftIntents.swift' if widget_sources.include?('BookdriftIntents.swift')
abort 'Widget target must not compile ShortcutBridgePlugin.swift' if widget_sources.include?('ShortcutBridgePlugin.swift')

%w[BookdriftWidget.swift BookdriftWidgetBundle.swift FocusLiveActivity.swift FocusActivityAttributes.swift].each do |name|
  abort "Widget target missing #{name}" unless widget_sources.include?(name)
end

abort 'FocusActivityBundle.swift must not be compiled in the widget' if widget_sources.include?('FocusActivityBundle.swift')

app_settings = app.build_configurations.first.build_settings
widget_settings = widget.build_configurations.first.build_settings
abort 'App bundle id' unless app_settings['PRODUCT_BUNDLE_IDENTIFIER'] == 'app.bookdrift'
abort 'Widget bundle id' unless widget_settings['PRODUCT_BUNDLE_IDENTIFIER'] == 'app.bookdrift.BookdriftWidget'
abort 'App entitlements' unless app_settings['CODE_SIGN_ENTITLEMENTS'] == 'App/App.entitlements'
abort 'Widget entitlements' unless widget_settings['CODE_SIGN_ENTITLEMENTS'] == 'BookdriftWidget/BookdriftWidget.entitlements'
abort 'Widget deployment target' unless widget_settings['IPHONEOS_DEPLOYMENT_TARGET'].to_f >= 16.2

plist = ROOT.join('ios/App/App/Info.plist').read
abort 'NSSupportsLiveActivities missing' unless plist.include?('NSSupportsLiveActivities')
abort 'bookdrift URL scheme missing' unless plist.include?('<string>bookdrift</string>')

abort 'App.entitlements missing group' unless ROOT.join('ios/App/App/App.entitlements').read.include?('group.app.bookdrift')
abort 'Widget entitlements missing group' unless ROOT.join('ios/App/BookdriftWidget/BookdriftWidget.entitlements').read.include?('group.app.bookdrift')

scheme = ROOT.join('ios/App/App.xcodeproj/xcshareddata/xcschemes/App.xcscheme')
abort 'shared App scheme missing' unless scheme.exist?

embedded = app.copy_files_build_phases.any? { |phase| phase.files_references.include?(widget.product_reference) }
abort 'widget is not embedded in the App target' unless embedded

puts 'validate-ios-project: widget, Live Activity, Siri shortcuts, entitlements, URL scheme, and scheme look correct'
